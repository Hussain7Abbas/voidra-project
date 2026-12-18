import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { buildStandaloneBundle } from "../src/standalone-install.ts";

const destination = process.argv[2];
if (!destination || process.argv.length !== 3)
  throw new Error("Specify a new standalone bundle directory");
const root = fileURLToPath(new URL("../../../", import.meta.url));
const output = resolve(destination);
await mkdir(output);
await buildStandaloneBundle(resolve(root, "skills"), resolve(output, "skills"));
await build({
  entryPoints: [resolve(root, "tools/run-engine/src/install-cli.ts")],
  outfile: resolve(output, "install.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
});
