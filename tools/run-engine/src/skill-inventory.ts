import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import { join } from "node:path";
import { hash, parseRecord } from "voidra";

export async function installedSkillInventory(
  root: string,
  home: string,
  client: "claude" | "codex",
) {
  const folder = client === "claude" ? ".claude" : ".agents";
  const directories: { scope: "project" | "user"; path: string }[] = [
    { scope: "project", path: join(root, folder, "skills") },
    { scope: "user", path: join(home, folder, "skills") },
  ];
  if (client === "codex")
    directories.push(
      { scope: "user", path: join(home, ".codex", "skills") },
      { scope: "user", path: join(home, ".codex", "skills", ".system") },
    );
  const rows: {
    name: string;
    description: string;
    path: string;
    revision: string;
    scope: "project" | "user";
  }[] = [];
  for (const { scope, path } of directories) {
    const entries = await readdir(path, { withFileTypes: true }).catch(
      (error) => {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
        throw error;
      },
    );
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.name) ||
        (!entry.isDirectory() && !entry.isSymbolicLink())
      )
        continue;
      const candidate = join(path, entry.name, "SKILL.md");
      const stat = await lstat(candidate).catch((error) => {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      });
      if (!stat?.isFile() || stat.size > 512 * 1024) continue;
      const bytes = await readFile(candidate);
      try {
        const data = parseRecord(candidate, bytes).data;
        if (
          typeof data.name !== "string" ||
          typeof data.description !== "string"
        )
          continue;
        rows.push({
          name: data.name,
          description: data.description,
          path: await realpath(candidate),
          revision: hash(bytes),
          scope,
        });
      } catch {
        // A malformed declaration is not an available skill.
      }
    }
  }
  return rows.map((entry) => ({
    ...entry,
    ambiguous: rows.filter(({ name }) => name === entry.name).length > 1,
  }));
}
