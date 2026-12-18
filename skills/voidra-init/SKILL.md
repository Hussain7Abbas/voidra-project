---
name: voidra-init
description: Bring an existing codebase into Voidra with a source-linked
  inferred profile, a glossary draft and instruction pointers. Use when code
  exists but .voidra does not. Creates no commits and changes no source code.
license: AGPL-3.0-or-later
metadata:
  version: "1.3.0"
  format-version: "1"
---

When asked to initialize a skills-first project, run
`node <skill-folder>/scripts/voidra.mjs task init "<project name>" --project .`
with the supplied name and optional `--mode auto|grilling`. Use the legacy
intake flow below for the legacy workflow. After standalone initialization or
adoption, use the installed Go helper `scripts/runtime.mjs skill setup --project .`
to install the capture-first guidance in the project agent instructions. Skills-first adoption of an existing
Voidra project uses `task preview` then user-authorized `task adopt <revision>`.


Read the repository instructions and [intake procedure](references/intake.md). Use the bundled [general template](references/templates/general/template.yaml); `--template <id>` selects another bundled template. The [format reference](references/format.md) defines the output.

1. Inspect the existing code and relevant manifests/docs. Do not read secrets or dependency/generated folders. Infer answers from actual files, with a relative file and line as source. Every template question gets an inferred answer; if evidence is absent, use null and name an inspected file with a note that it did not establish an answer. Never label an inference confirmed or invent a decision.
2. Draft glossary terms from the observed code. Preserve an existing GLOSSARY.md. Send the report to `scripts/init.mjs` as JSON on stdin. The helper validates it, creates a complete .voidra atomically, writes a glossary only if absent and preserves existing instruction text when adding the Voidra pointer. Follow the exact report shape in the procedure. Do not hand-edit files around the helper or overwrite an existing planning folder.
3. Run `node <skill-folder>/scripts/voidra.mjs check .` after the completed intake group. Inspect the created files and diff against the allowed paths. Stop on validation or recovery conflicts. Do not edit source code, commit, tag or push.
4. List every created/changed path, what was inferred and where the evidence came from. Leave the answers for the person to confirm in the app. Do not start Bootstrap or other implementation.

The user's instructions take precedence. Allowed writes are .voidra/, a new GLOSSARY.md, and the AGENTS.md/CLAUDE.md instruction pointers described in the procedure. Report partial failure clearly; never repair unrelated files silently.

Validation uses the matching [bundled checker](scripts/voidra.mjs), which also supports `version` and operation `recover`. It works offline. A legacy generated `npx voidra@<this skill’s version> check` pointer names the same checker; use the bundled copy without changing project instructions. Preserve additional project checks. Do not install or downgrade a registry validator to bypass a check.

For the skills-first workflow, initialize a new project with
`node <skill-folder>/scripts/voidra.mjs task init "<project name>" --project .`.
For an existing Voidra project, show `task preview` first and apply `task adopt <revision>`
when the user accepts that project change. Both commands support `--mode auto|grilling`.
This setup is independent of the desktop and works without a package manifest.
