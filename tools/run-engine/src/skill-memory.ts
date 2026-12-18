import { createHash, randomUUID } from "node:crypto";
import {
  link,
  lstat,
  mkdir,
  open,
  readdir,
  readFile,
  unlink,
} from "node:fs/promises";
import { join } from "node:path";
import { readSkillProject, skillWorkRecord } from "voidra";
import { z } from "zod";

const ruleSchema = z.strictObject({
  id: z.string().regex(/^[a-f0-9]{64}$/),
  key: z.string().min(1),
  scope: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("project"), project: z.string().min(1) }),
    z.strictObject({
      kind: z.literal("global"),
      conditions: z.string().min(1),
    }),
  ]),
  text: z.string().min(1),
  selected: z.array(z.string()),
  source: z.strictObject({
    project: z.string(),
    task: z.string(),
    question: z.uuid(),
    at: z.iso.datetime(),
  }),
});
type Rule = z.infer<typeof ruleSchema>;
const revocationSchema = z.strictObject({
  id: ruleSchema.shape.id,
  by: z.string().min(1),
  at: z.iso.datetime(),
});

async function directory(path: string, create: boolean): Promise<boolean> {
  if (create)
    await mkdir(path, { mode: 0o700 }).catch((error) => {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    });
  const stat = await lstat(path).catch((error) => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });
  if (!stat) return false;
  if (!stat.isDirectory() || stat.isSymbolicLink())
    throw new Error(`Invalid memory directory: ${path}`);
  return true;
}

async function rulesDirectory(home: string, create: boolean) {
  if (!(await directory(home, false)))
    throw new Error("User directory is missing");
  const store = join(home, ".voidra");
  if (!(await directory(store, create))) return null;
  const rules = join(store, "rules");
  return (await directory(rules, create)) ? rules : null;
}

async function readRule(path: string): Promise<Rule | null> {
  const stat = await lstat(path).catch((error) => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });
  if (!stat) return null;
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 64 * 1024)
    throw new Error("Invalid memory record");
  return ruleSchema.parse(JSON.parse(await readFile(path, "utf8")));
}

export async function promoteSkillAnswer(
  root: string,
  home: string,
  task: string,
  questionId: string,
  scope: unknown,
) {
  const project = await readSkillProject(root);
  const projectId = project.metadata?.project.id;
  if (!projectId) throw new Error("Project identity is missing");
  const question = skillWorkRecord(project, task).state.questions?.find(
    ({ id }) => id === questionId,
  );
  const answer = question?.answers.at(-1);
  if (!question || !answer?.reuseGlobally)
    throw new Error("This answer has no explicit reuse choice");
  const target = ruleSchema.shape.scope.parse(scope);
  if (target.kind === "project" && target.project !== projectId)
    throw new Error("Project scope must match the answer's project");
  const source = {
    project: projectId,
    task,
    question: questionId,
    at: answer.at,
  };
  const record = ruleSchema.parse({
    id: createHash("sha256")
      .update(JSON.stringify([source, target]))
      .digest("hex"),
    key: question.text,
    scope: target,
    text: answer.text || answer.selections.join(", "),
    selected: answer.selections,
    source,
  });
  const folder = await rulesDirectory(home, true);
  if (!folder) throw new Error("Could not initialize the user rules directory");
  const path = join(folder, `${record.id}.json`);
  const previous = await readRule(path);
  if (previous) {
    if (JSON.stringify(previous) !== JSON.stringify(record))
      throw new Error("Saved answer changed");
    return previous;
  }
  await createUserRecord(folder, path, `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

async function createUserRecord(folder: string, path: string, content: string) {
  const stage = join(folder, `.${randomUUID()}.tmp`);
  try {
    const temporary = await open(stage, "wx", 0o600);
    try {
      await temporary.writeFile(content);
      await temporary.sync();
    } finally {
      await temporary.close();
    }
    try {
      await link(stage, path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const present = await lstat(path);
      if (
        !present.isFile() ||
        present.isSymbolicLink() ||
        present.size > 64 * 1024
      )
        throw new Error("Invalid existing rule operation");
      if ((await readFile(path, "utf8")) !== content)
        throw new Error("Saved rule operation differs");
    }
  } finally {
    await unlink(stage).catch((error) => {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    });
  }
}

/** Keep the original saved rule for historical sources and remove it from lookup. */
export async function revokeSkillRule(home: string, id: string, by: string) {
  const folder = await rulesDirectory(home, false);
  const key = ruleSchema.shape.id.parse(id);
  if (!folder || !(await readRule(join(folder, `${key}.json`))))
    throw new Error("No saved rule matches that ID");
  const target = join(folder, `${key}.revoked`);
  const existing = await readRevocation(folder, key);
  if (existing) return existing;
  const event = revocationSchema.parse({
    id: key,
    by,
    at: new Date().toISOString(),
  });
  await createUserRecord(folder, target, `${JSON.stringify(event, null, 2)}\n`);
  return event;
}

async function readRevocation(folder: string, key: string) {
  const path = join(folder, `${key}.revoked`);
  try {
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 64 * 1024)
      throw new Error("Invalid rule revocation record");
    const event = revocationSchema.parse(
      JSON.parse(await readFile(path, "utf8")),
    );
    if (event.id !== key) throw new Error("Rule revocation identity mismatch");
    return event;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function findSkillRules(
  home: string,
  project: string,
  key?: string,
) {
  const folder = await rulesDirectory(home, false);
  if (!folder) return [];
  const entries = [];
  for (const file of (await readdir(folder)).sort()) {
    if (!/^[a-f0-9]{64}\.json$/.test(file)) continue;
    const rule = await readRule(join(folder, file));
    if (!rule || file !== `${rule.id}.json`)
      throw new Error("Memory record identity mismatch");
    if (key && rule.key !== key) continue;
    if (await readRevocation(folder, rule.id)) continue;
    if (rule.scope.kind === "project" && rule.scope.project !== project)
      continue;
    entries.push(rule);
  }
  return entries.sort((left, right) => {
    const specificity =
      Number(right.scope.kind === "project") -
      Number(left.scope.kind === "project");
    return (
      specificity ||
      right.source.at.localeCompare(left.source.at) ||
      left.id.localeCompare(right.id)
    );
  });
}
