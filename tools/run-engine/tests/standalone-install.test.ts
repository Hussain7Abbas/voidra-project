import { execFileSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import {
  applyStandaloneInstall,
  buildStandaloneBundle,
  previewStandaloneInstall,
  restoreStandaloneBackup,
} from "../src/standalone-install.ts";

const source = fileURLToPath(new URL("../../../skills", import.meta.url));
test("copies the real standalone bundle, preserves edits, and runs the installed checker", async () => {
  const root = await mkdtemp(join(tmpdir(), "voidra-bundle-"));
  try {
    const bundle = join(root, "bundle");
    const home = join(root, "home");
    const project = join(root, "project");
    await mkdir(home);
    await mkdir(project);
    await buildStandaloneBundle(source, bundle);
    const preview = await previewStandaloneInstall(bundle, home, "codex");
    expect(preview.length).toBeGreaterThan(1);
    expect(preview.every((entry) => entry.target.state === "absent")).toBe(
      true,
    );
    expect(
      await applyStandaloneInstall(bundle, home, "codex", "install"),
    ).toHaveLength(preview.length);
    expect(
      await applyStandaloneInstall(bundle, home, "codex", "install"),
    ).toEqual([]);
    const skill = join(home, ".agents/skills/voidra-go");
    const cli = join(skill, "scripts/voidra.mjs");
    expect(
      execFileSync(process.execPath, [cli, "task", "init", "Example"], {
        cwd: project,
        encoding: "utf8",
      }),
    ).toContain("committed");
    expect(
      execFileSync(
        process.execPath,
        [cli, "task", "capture", "Export receipts"],
        { cwd: project, encoding: "utf8" },
      ),
    ).toContain('"step": "intake"');
    const review = execFileSync(
      process.execPath,
      [cli, "task", "capture", "Test receipts", "--step", "qa"],
      { cwd: project, encoding: "utf8" },
    );
    expect(JSON.parse(review)).toMatchObject({
      step: "qa",
      intent: "step",
      stopAt: "qa",
    });
    expect(
      execFileSync(process.execPath, [cli, "check"], {
        cwd: project,
        encoding: "utf8",
      }),
    ).toContain("valid");
    await rename(skill, join(home, ".agents/skills/.voidra-go.voidra-backup"));
    const interrupted = (
      await previewStandaloneInstall(bundle, home, "codex")
    ).find(({ name }) => name === "voidra-go");
    await expect(
      applyStandaloneInstall(bundle, home, "codex", "install"),
    ).rejects.toThrow(/Interrupted install/);
    if (!interrupted?.backup.revision)
      throw new Error("Expected a recovery backup");
    await restoreStandaloneBackup(
      home,
      "codex",
      "voidra-go",
      interrupted.backup.revision,
    );
    await writeFile(join(skill, "SKILL.md"), "local edit");
    expect(
      await applyStandaloneInstall(bundle, home, "codex", "uninstall"),
    ).toContainEqual({ name: "voidra-go", state: "preserved" });
    expect(await readFile(join(skill, "SKILL.md"), "utf8")).toBe("local edit");
    await symlink(join(home, ".agents"), join(home, ".claude"));
    await expect(
      previewStandaloneInstall(bundle, home, "claude"),
    ).rejects.toThrow(/real directory/);
    await writeFile(join(bundle, "voidra-go/SKILL.md"), "bad bundle");
    await expect(
      previewStandaloneInstall(bundle, home, "codex"),
    ).rejects.toThrow(/Bundle changed/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
