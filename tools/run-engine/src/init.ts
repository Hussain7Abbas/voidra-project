import { randomUUID } from "node:crypto";
import {
  lstat,
  readFile,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import {
  applyOperation,
  checkProject,
  detectCode,
  type IntakeOptions,
  initializeProject,
  PACKAGE_VERSION,
  type Template,
} from "voidra";

const section = `\n<!-- Voidra planning -->\n## Voidra planning\n\nRead [.voidra/README.md](.voidra/README.md), the project profile and action before work. Respect the question, exact-content plan and review gates. Use the Voidra skills for tracked work, and validate after planning writes with the matching installed skill’s bundled checker (Voidra ${PACKAGE_VERSION}): \`node <skill-folder>/scripts/voidra.mjs check .\`. Registry installation is not required.\n`;
async function readInstruction(
  root: string,
  name: string,
): Promise<string | null> {
  try {
    if ((await lstat(join(root, name))).isSymbolicLink())
      throw new Error(`Instruction path is a symlink: ${name}`);
    return await readFile(join(root, name), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
async function writeInstruction(
  root: string,
  name: "AGENTS.md" | "CLAUDE.md",
  before: string | null,
  after: string,
): Promise<void> {
  const current = await readInstruction(root, name);
  if (current !== before)
    throw new Error(`Instruction changed during intake: ${name}`);
  if (before === after) return;
  const file = join(root, name),
    temp = join(dirname(file), `.${name}.voidra-${randomUUID()}.tmp`);
  try {
    await writeFile(temp, after, { mode: 0o644 });
    if ((await readInstruction(root, name)) !== before)
      throw new Error(`Instruction changed during intake: ${name}`);
    await rename(temp, file);
  } finally {
    await rm(temp, { force: true });
  }
}
async function validSource(root: string, source: string): Promise<void> {
  const path = source.split(/:\d+/)[0]?.trim() ?? "";
  if (!path || isAbsolute(path) || path.split(/[\\/]/).includes(".."))
    throw new Error("Inference source must name a file inside the project");
  const canonical = await realpath(root);
  let target = canonical;
  for (const part of path.split("/")) {
    target = join(target, part);
    const stat = await lstat(target).catch(() => null);
    if (!stat || stat.isSymbolicLink())
      throw new Error(`Inference source is missing or linked: ${path}`);
  }
  const located = await realpath(resolve(root, path));
  if (
    relative(canonical, located).startsWith("..") ||
    !(await lstat(located)).isFile()
  )
    throw new Error(`Inference source is not a project file: ${path}`);
}
export async function initializeExisting(
  root: string,
  template: Template,
  options: IntakeOptions & {
    glossary: string;
    checkpoint?: () => Promise<void> | void;
  },
): Promise<{ paths: string[] }> {
  if (!(await detectCode(root)).hasCode)
    throw new Error("No existing code detected; use new-project onboarding");
  for (const answer of Object.values(options.answers)) {
    if (!answer.source) throw new Error("Every inference requires a source");
    await validSource(root, answer.source);
  }
  const agents = await readInstruction(root, "AGENTS.md"),
    claude = await readInstruction(root, "CLAUDE.md"),
    glossary = await readInstruction(root, "GLOSSARY.md");
  if (!options.glossary.trim()) throw new Error("A draft glossary is required");
  const result = await initializeProject(root, template, {
      ...options,
      inferred: true,
      bootstrap: false,
      by: "Agent",
    }),
    paths = [...result.paths];
  const verify = async () => {
    const checked = await checkProject(root);
    if (checked.diagnostics.length)
      throw new Error(checked.diagnostics.map((d) => d.message).join("; "));
  };
  await verify();
  await options.checkpoint?.();
  if (glossary === null) {
    await applyOperation(
      root,
      {
        changes: [
          {
            path: "GLOSSARY.md",
            expectedHash: null,
            content: options.glossary,
          },
        ],
      },
      { allowGlossary: true },
    );
    paths.push("GLOSSARY.md");
    await verify();
  }
  const append = (before: string | null) =>
    before?.includes(".voidra/README.md")
      ? before
      : (before ?? "# Project instructions\n") + section;
  if (agents !== null || claude === null || claude.trim() === "@AGENTS.md") {
    const after = append(agents);
    await writeInstruction(root, "AGENTS.md", agents, after);
    if (after !== agents) paths.push("AGENTS.md");
    await verify();
    if (claude === null) {
      await writeInstruction(root, "CLAUDE.md", null, "@AGENTS.md\n");
      paths.push("CLAUDE.md");
      await verify();
    } else if (claude.trim() !== "@AGENTS.md") {
      const afterClaude = append(claude);
      await writeInstruction(root, "CLAUDE.md", claude, afterClaude);
      if (afterClaude !== claude) paths.push("CLAUDE.md");
      await verify();
    }
  } else {
    const after = append(claude);
    await writeInstruction(root, "CLAUDE.md", claude, after);
    if (after !== claude) paths.push("CLAUDE.md");
    await verify();
    // Preserve Claude-only rules and give Codex the same instruction entry point.
    await writeInstruction(
      root,
      "AGENTS.md",
      null,
      `# Project instructions\n\nRead [CLAUDE.md](CLAUDE.md) for existing project instructions.\n${section}`,
    );
    paths.push("AGENTS.md");
    await verify();
  }
  return { paths };
}

const skillPointer = `
<!-- Voidra standalone workflow -->
## Voidra standalone workflow

Read [.voidra/README.md](.voidra/README.md) and use the installed Voidra workflow skill.
Capture new work in Intake unless the user specifies work to plan, execute, or review.
Keep status questions, answers, comments and settings changes in their existing context.
Honor the requested stopping point and the project's saved mode, including explicit overrides.
`;

/** Install contextual routing in agent entry files while preserving existing text. */
export async function configureSkillInstructions(
  root: string,
): Promise<string[]> {
  const project = await checkProject(root);
  if (!project.metadata?.skillWorkflow || project.diagnostics.length)
    throw new Error("Use a valid adopted standalone project");
  const agents = await readInstruction(root, "AGENTS.md");
  const claude = await readInstruction(root, "CLAUDE.md");
  const header = "# Project instructions\n";
  const pointer = "@AGENTS.md\n";
  const agentsText = agents ?? header;
  const configured = agentsText.includes("<!-- Voidra standalone workflow -->");
  const nextAgents = configured
    ? agentsText.replace(
        /^# Project instructions\\n(?=\n<!-- Voidra standalone workflow -->)/,
        header,
      )
    : `${agentsText}${skillPointer}`;
  const escapedSuffix = "\\n\\n@AGENTS.md\\n";
  const claudeText =
    configured && claude === "@AGENTS.md\\n"
      ? pointer
      : configured && claude?.endsWith(escapedSuffix)
        ? `${claude.slice(0, -escapedSuffix.length)}\n\n${pointer}`
        : claude;
  const nextClaude = claudeText
    ?.split(/\r?\n/)
    .some((line) => line.trim() === "@AGENTS.md")
    ? claudeText
    : claudeText === null
      ? pointer
      : `${claudeText}${claudeText.endsWith("\n") ? "\n" : "\n\n"}${pointer}`;
  await writeInstruction(root, "AGENTS.md", agents, nextAgents);
  await writeInstruction(root, "CLAUDE.md", claude, nextClaude);
  return [
    ...(nextAgents !== agents ? ["AGENTS.md"] : []),
    ...(nextClaude !== claude ? ["CLAUDE.md"] : []),
  ];
}
