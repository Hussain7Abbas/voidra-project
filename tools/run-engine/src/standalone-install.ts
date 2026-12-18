import { createHash, randomUUID } from "node:crypto";
import {
  cp,
  lstat,
  mkdir,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const marker = "voidra-install.json";
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const name = z.string().regex(/^voidra-[a-z0-9-]+$/);
const catalog = z.array(z.strictObject({ name, revision: sha })).min(1);
const clientSchema = z.enum(["claude", "codex"]);
type Client = z.infer<typeof clientSchema>;

async function stat(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function directory(path: string) {
  const info = await stat(path);
  if (!info?.isDirectory() || info.isSymbolicLink())
    throw new Error(`Expected a real directory: ${path}`);
}

async function fingerprint(root: string, omitMarker = false): Promise<string> {
  const digest = createHash("sha256");
  async function visit(path: string, relative: string) {
    const info = await lstat(path);
    if (info.isDirectory()) {
      digest.update(JSON.stringify([relative, "directory"]));
      for (const entry of (await readdir(path)).sort()) {
        if (omitMarker && !relative && entry === marker) continue;
        await visit(
          join(path, entry),
          relative ? `${relative}/${entry}` : entry,
        );
      }
    } else if (info.isFile()) {
      const bytes = await readFile(path);
      digest
        .update(JSON.stringify([relative, info.mode & 0o111, bytes.length]))
        .update(bytes);
    } else throw new Error(`Unsupported or linked bundle path: ${path}`);
  }
  await visit(root, "");
  return digest.digest("hex");
}

export async function buildStandaloneBundle(
  source: string,
  destination: string,
) {
  await mkdir(destination);
  const entries = [];
  for (const entry of (await readdir(source)).sort()) {
    if (!name.safeParse(entry).success) continue;
    await directory(join(source, entry));
    for (const file of ["SKILL.md", "LICENSE", "scripts/voidra.mjs"]) {
      if (!(await lstat(join(source, entry, file))).isFile())
        throw new Error(`Missing skill payload: ${entry}/${file}`);
    }
    const revision = await fingerprint(join(source, entry));
    const target = join(destination, entry);
    await cp(join(source, entry), target, {
      recursive: true,
      force: false,
      errorOnExist: true,
    });
    if (revision !== (await fingerprint(target)))
      throw new Error(`Source skill changed during copy: ${entry}`);
    entries.push({ name: entry, revision });
  }
  await writeFile(
    join(destination, "catalog.json"),
    `${JSON.stringify(catalog.parse(entries), null, 2)}\n`,
    { flag: "wx" },
  );
}

async function targetDirectory(root: string, client: Client, create = false) {
  await directory(root);
  const base = await realpath(root);
  const paths = [join(base, client === "claude" ? ".claude" : ".agents")];
  paths.push(join(paths[0] as string, "skills"));
  for (const path of paths) {
    if (!(await stat(path)) && create)
      await mkdir(path).catch((error) => {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      });
    if (await stat(path)) await directory(path);
  }
  return paths[1] as string;
}

async function readCatalog(bundle: string) {
  await directory(bundle);
  const path = join(bundle, "catalog.json");
  if (!(await lstat(path)).isFile()) throw new Error("Invalid bundle catalog");
  const entries = catalog.parse(JSON.parse(await readFile(path, "utf8")));
  const expected = new Set(entries.map((entry) => entry.name));
  if (expected.size !== entries.length)
    throw new Error("Duplicate bundle member");
  for (const { name, revision } of entries) {
    const target = join(bundle, name);
    await directory(target);
    if ((await fingerprint(target)) !== revision)
      throw new Error(`Bundle changed: ${name}`);
  }
  return entries;
}

async function installed(path: string) {
  if (!(await stat(path))) return { state: "absent" as const, revision: null };
  await directory(path);
  const revision = await fingerprint(path);
  const markerPath = join(path, marker);
  const saved = (await stat(markerPath))?.isFile()
    ? (await readFile(markerPath, "utf8")).trim()
    : null;
  const payload = await fingerprint(path, true);
  return saved === payload
    ? { state: "managed" as const, revision, payload }
    : { state: "edited" as const, revision };
}

export async function previewStandaloneInstall(
  bundle: string,
  root: string,
  client: Client,
) {
  const parent = await targetDirectory(root, clientSchema.parse(client));
  const entries = await readCatalog(bundle);
  return Promise.all(
    entries.map(async (entry) => {
      const target = await installed(join(parent, entry.name));
      return {
        ...entry,
        target,
        backup: await installed(join(parent, `.${entry.name}.voidra-backup`)),
        current:
          target.state === "managed" && target.payload === entry.revision,
      };
    }),
  );
}

/** Restore an interrupted replacement without overwriting a newer installation. */
export async function restoreStandaloneBackup(
  root: string,
  client: Client,
  skill: string,
  revision: string,
) {
  const parent = await targetDirectory(root, clientSchema.parse(client));
  const skillName = name.parse(skill);
  const target = join(parent, skillName);
  const backup = join(parent, `.${skillName}.voidra-backup`);
  const saved = await installed(backup);
  if (saved.state === "absent" || saved.revision !== sha.parse(revision))
    throw new Error("Backup changed; preview again");
  if (await stat(target))
    throw new Error("A current installation exists; preserve both copies");
  await rename(backup, target);
}

export async function applyStandaloneInstall(
  bundle: string,
  root: string,
  client: Client,
  operation: "install" | "uninstall",
  replace?: { name: string; revision: string },
) {
  const rows = await previewStandaloneInstall(bundle, root, client);
  const parent = await targetDirectory(root, client, operation === "install");
  const results = [];
  for (const entry of rows) {
    const target = join(parent, entry.name);
    if (entry.backup.state !== "absent")
      throw new Error(
        `Interrupted install for ${entry.name}; inspect the backup in preview`,
      );
    const authorized =
      operation === "install" &&
      replace?.name === entry.name &&
      replace.revision === entry.target.revision;
    if (entry.target.state === "edited" && !authorized) {
      results.push({ name: entry.name, state: "preserved" });
      continue;
    }
    if (
      (operation === "install" && entry.current) ||
      (operation === "uninstall" && entry.target.state === "absent")
    )
      continue;
    const staged = join(parent, `.voidra-stage-${randomUUID()}`);
    const backup = join(parent, `.${entry.name}.voidra-backup`);
    if (await stat(backup))
      throw new Error(`Interrupted install; inspect saved copy: ${backup}`);
    try {
      if (operation === "install") {
        await cp(join(bundle, entry.name), staged, {
          recursive: true,
          force: false,
          errorOnExist: true,
        });
        if ((await fingerprint(staged)) !== entry.revision)
          throw new Error("Staged bundle changed");
        await writeFile(join(staged, marker), `${entry.revision}\n`, {
          flag: "wx",
        });
      }
      if ((await installed(target)).revision !== entry.target.revision)
        throw new Error(`Installed skill changed: ${entry.name}`);
      if (entry.target.state !== "absent") await rename(target, backup);
      try {
        if (operation === "install") await rename(staged, target);
      } catch (error) {
        if (!(await stat(target)) && (await stat(backup)))
          await rename(backup, target);
        throw error;
      }
      if (await stat(backup)) await rm(backup, { recursive: true });
      results.push({
        name: entry.name,
        state: operation === "install" ? "installed" : "removed",
      });
    } finally {
      await rm(staged, { recursive: true, force: true });
    }
  }
  return results;
}
