import { execFile } from "node:child_process";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { hash } from "voidra";
import { z } from "zod";
import { reconcileSelectedIndex } from "./run.ts";
import {
  assertSubmoduleEdit,
  assertSubmoduleReady,
  parentCommitPaths,
  planSubmoduleCommits,
  readSubmodules,
} from "./submodules.ts";

const execute = promisify(execFile);
const objectId = z.string().regex(/^[a-f0-9]{40,64}$/);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const containsPath = z
  .string()
  .refine(
    (path) =>
      path
        .split("/")
        .every(
          (part) => part && part !== "." && part !== ".." && part !== ".git",
        ) && !/[\0\\]/.test(path),
  );
export const skillGitIntentSchema = z.strictObject({
  message: z.string().min(1),
  source: digest,
  repositories: z
    .array(
      z.strictObject({
        path: z.union([z.literal(""), containsPath]),
        base: objectId.nullable(),
        branch: z.string().startsWith("refs/heads/").nullable(),
        indexBefore: z.string(),
        tags: z.string(),
        paths: z.array(containsPath).min(1),
        commit: objectId.optional(),
      }),
    )
    .min(1),
});
type CommitIntent = z.infer<typeof skillGitIntentSchema>;
type Repository = CommitIntent["repositories"][number];

async function git(root: string, args: string[], index?: string) {
  const env = { ...process.env };
  delete env.GIT_INDEX_FILE;
  if (index) env.GIT_INDEX_FILE = index;
  return (
    await execute("git", ["--literal-pathspecs", ...args], {
      cwd: root,
      env,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    })
  ).stdout;
}

async function head(root: string) {
  try {
    return objectId.parse(
      (await git(root, ["rev-parse", "--verify", "HEAD"])).trim(),
    );
  } catch (error) {
    if ((error as { code?: number }).code !== 128) throw error;
    return null;
  }
}

async function branchName(root: string): Promise<string | null> {
  try {
    return (await git(root, ["symbolic-ref", "--quiet", "HEAD"])).trim();
  } catch (error) {
    if ((error as { code?: number }).code !== 1) throw error;
    return null;
  }
}

async function description(root: string, path: string, paths: string[]) {
  const folder = join(root, path);
  await assertSubmoduleReady(root, path);
  const [base, branch, indexBefore, tags] = await Promise.all([
    head(folder),
    branchName(folder),
    git(folder, ["ls-files", "--stage", "-z", "--", ...paths]),
    readTags(folder),
  ]);
  return { path, base, branch, indexBefore, tags, paths };
}

function readTags(folder: string) {
  return git(folder, [
    "for-each-ref",
    "--format=%(refname):%(objectname)",
    "refs/tags",
  ]);
}

export async function prepareSkillGit(
  root: string,
  paths: string[],
  message: string,
  source: string,
): Promise<CommitIntent> {
  if (
    !paths.length ||
    !message.trim() ||
    /^Voidra-(?:Work|Stage):/m.test(message)
  )
    throw new Error(
      "Provide selected source paths and a commit message without Voidra trailers",
    );
  if (
    (await git(root, ["rev-parse", "--is-inside-work-tree"])).trim() !== "true"
  )
    throw new Error("Skill commit needs a Git worktree");
  const modules = await readSubmodules(root);
  for (const path of paths) assertSubmoduleEdit(path, modules);
  const plans = await planSubmoduleCommits(root, paths, modules);
  const repositories: Repository[] = [];
  for (const plan of plans)
    repositories.push(await description(root, plan.path, plan.paths));
  repositories.push(
    await description(root, "", parentCommitPaths(paths, plans)),
  );
  return skillGitIntentSchema.parse({ message, source, repositories });
}

async function verifyRepository(root: string, plan: Repository) {
  const [branch, tags] = await Promise.all([branchName(root), readTags(root)]);
  if (branch !== plan.branch)
    throw new Error("Git branch changed during skill commit");
  if (tags !== plan.tags)
    throw new Error("Git tags changed during skill commit");
}

async function existingReceipt(
  root: string,
  plan: Repository,
  trailer: string,
) {
  const commit = await head(root);
  if (commit === plan.base && !plan.commit) return null;
  if (!commit || (plan.commit && plan.commit !== commit))
    throw new Error("Git HEAD changed after the skill commit intent");
  const [ancestor, body] = await Promise.all([
    git(root, ["rev-list", "--parents", "-n", "1", commit]),
    git(root, ["show", "-s", "--format=%B", commit]),
  ]);
  const parents = ancestor.trim().split(" ").slice(1);
  if (
    (plan.base
      ? parents.length !== 1 || parents[0] !== plan.base
      : parents.length !== 0) ||
    !body.includes(trailer)
  )
    throw new Error("Git HEAD changed outside the skill commit");
  return commit;
}

export async function commitSkillPaths(
  root: string,
  token: string,
  id: string,
  input: CommitIntent,
  checkpoint: (intent: CommitIntent) => Promise<void>,
  verify: () => Promise<void>,
) {
  const intent = skillGitIntentSchema.parse(input);
  if (
    !/^idea-[0-9a-hjkmnp-tv-z]{6}$/.test(id) ||
    !/^[0-9a-f-]{36}$/.test(token)
  )
    throw new Error("Invalid commit work identity");
  const trailer = `\n\nVoidra-Work: ${id}\nVoidra-Stage: ${token}\n`;
  for (const plan of intent.repositories) {
    await verify();
    const repository = join(root, plan.path);
    await verifyRepository(repository, plan);
    const index = join(
      root,
      ".voidra/local",
      `skill-index-${token}-${hash(plan.path).slice(0, 12)}`,
    );
    let commit = await existingReceipt(repository, plan, trailer);
    if (!commit) {
      await assertSubmoduleReady(root, plan.path);
      if (
        (await git(repository, [
          "ls-files",
          "--stage",
          "-z",
          "--",
          ...plan.paths,
        ])) !== plan.indexBefore
      )
        throw new Error(
          "Selected Git index changed; existing staging is preserved",
        );
      await rm(index, { force: true });
      await git(repository, ["read-tree", plan.base ?? "--empty"], index);
      await git(repository, ["add", "--all", "--", ...plan.paths], index);
      await verify();
      if ((await head(repository)) !== plan.base)
        throw new Error("Git HEAD changed before committing");
      await git(
        repository,
        ["commit", "-m", `${intent.message}${trailer}`],
        index,
      );
      commit = await existingReceipt(repository, plan, trailer);
      if (!commit) throw new Error("Skill commit receipt is missing");
    }
    plan.commit = commit;
    await checkpoint(intent);
    await reconcileSelectedIndex(
      repository,
      plan.paths,
      plan.indexBefore,
      commit,
    );
    await rm(index, { force: true });
  }
  return intent.repositories.map(({ path, commit }) => ({
    path,
    commit: objectId.parse(commit),
  }));
}
