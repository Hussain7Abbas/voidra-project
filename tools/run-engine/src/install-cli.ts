import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  applyStandaloneInstall,
  previewStandaloneInstall,
  restoreStandaloneBackup,
} from "./standalone-install.ts";

const [operation, client, target = homedir(), skill, revision, extra] =
  process.argv.slice(2);
if (
  extra ||
  (client !== "claude" && client !== "codex") ||
  (operation !== "preview" &&
    operation !== "install" &&
    operation !== "uninstall" &&
    operation !== "restore") ||
  ((operation === "restore" || skill) &&
    (!skill ||
      !revision ||
      (operation !== "install" && operation !== "restore")))
) {
  process.stderr.write(
    "Usage: node install.mjs <preview|install|uninstall|restore> <claude|codex> [directory] [skill revision]\n",
  );
  process.exitCode = 2;
} else {
  const bundle = fileURLToPath(new URL("./skills/", import.meta.url));
  try {
    if (operation === "restore" && skill && revision) {
      await restoreStandaloneBackup(target, client, skill, revision);
      process.stdout.write(`Restored ${skill}\n`);
    } else if (operation !== "restore") {
      const result =
        operation === "preview"
          ? await previewStandaloneInstall(bundle, target, client)
          : await applyStandaloneInstall(
              bundle,
              target,
              client,
              operation,
              skill && revision ? { name: skill, revision } : undefined,
            );
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    }
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n`);
    process.exitCode = 1;
  }
}
