import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { lstat, realpath } from "node:fs/promises";
import { hostname } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import {
  applyOperation,
  hash,
  readSkillProject,
  selectSkillDefinition,
  skillEvent,
  skillGroupGuards,
  skillGuard,
  skillLockGuards,
  skillMetadataPath,
  skillPlanBinding,
  skillQuestion,
  skillStageLockPath,
  skillStep,
  skillWorkRecord,
  writeSkillWork,
} from "voidra";
import { z } from "zod";
import { processIdentity } from "./lock.ts";
import { snapshotSources } from "./run.ts";
import {
  commitSkillPaths,
  prepareSkillGit,
  skillGitIntentSchema,
} from "./skill-stage-git.ts";
import { changedRepositoryPaths, readSubmodules } from "./submodules.ts";

const run = promisify(execFile);
const ignored = new Set([
  ".git",
  ".voidra",
  ".agents",
  ".claude",
  "node_modules",
  ".DS_Store",
]);
const lockSchema = z.strictObject({
  token: z.uuid(),
  id: z.string(),
  revision: z.string(),
  metadata: z.string(),
  pid: z.number().int().positive(),
  identity: z.string(),
  host: z.string(),
  step: skillStep,
  mode: z.enum(["auto", "grilling"]),
  kind: z.enum(["read", "write"]),
  source: z.record(z.string(), z.string().nullable()),
  git: z.string(),
  paths: z.array(z.string()),
  commitIntent: skillGitIntentSchema.optional(),
  finishReport: z.json().optional(),
  finishBy: z.string().optional(),
});
const reportSchema = z.strictObject({
  summary: z.string().min(1),
  commitMessage: z.string().min(1).optional(),
  outcome: z.enum(["pass", "findings", "blocked", "questions"]),
  checks: z
    .array(
      z.strictObject({
        name: z.string().min(1),
        passed: z.boolean(),
        evidence: z.string().min(1),
      }),
    )
    .min(1),
  skills: z
    .array(
      z.strictObject({
        name: z.string().min(1),
        scope: z.enum(["project", "user"]),
        revision: z.string(),
      }),
    )
    .default([]),
  rework: skillStep.optional(),
  idea: z.string().min(1).optional(),
  questions: z
    .array(skillQuestion.omit({ id: true, answers: true }))
    .optional(),
});
const absolutePath = /^(?!\/)(?!.*(?:^|\/)\.\.?($|\/))[^\0\\]+$/;
function sourcePath(path: string) {
  if (
    !absolutePath.test(path) ||
    path
      .split("/")
      .some(
        (part) => ignored.has(part) || part === "" || part.startsWith(".env"),
      )
  )
    throw new Error(`Invalid stage path: ${path}`);
  return path;
}

async function writableSourcePath(root: string, path: string) {
  const parts = sourcePath(path).split("/");
  let cursor = root;
  for (const [index, part] of parts.entries()) {
    cursor = join(cursor, part);
    const stat = await lstat(cursor).catch((error) => {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    });
    if (!stat) break;
    if (
      stat.isSymbolicLink() ||
      (index === parts.length - 1 ? !stat.isFile() : !stat.isDirectory())
    )
      throw new Error(
        `Source path must stay within regular project files: ${path}`,
      );
  }
  return path;
}

async function git(root: string, args: string[]) {
  return run("git", ["-C", root, ...args], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
}

async function snapshot(root: string) {
  const top = await git(root, ["rev-parse", "--show-toplevel"]).catch(
    (error) => {
      if (
        (error as { code?: number }).code !== 128 ||
        !String((error as { stderr?: string }).stderr).includes(
          "not a git repository",
        )
      )
        throw error;
      return null;
    },
  );
  const source = await snapshotSources(root);
  if (!top) return { source, git: "no-git", dirty: [] as string[] };
  if ((await realpath(top.stdout.trim())) !== (await realpath(root)))
    throw new Error("Select the Git worktree root");
  const modules = await readSubmodules(root);
  const repositories = [
    "",
    ...Object.keys(modules).filter((path) => modules[path]?.initialized),
  ];
  const states = await Promise.all(
    repositories.map(async (prefix) => {
      const directory = join(root, prefix);
      const [index, refs, head] = await Promise.all([
        git(directory, ["ls-files", "-z", "--stage"]),
        git(directory, [
          "for-each-ref",
          "--format=%(objectname) %(refname)",
          "refs/tags",
        ]),
        git(directory, ["rev-parse", "--verify", "HEAD"]).catch((error) => {
          if ((error as { code?: number }).code !== 128) throw error;
          return { stdout: "unborn" };
        }),
      ]);
      return [prefix, index.stdout, refs.stdout, head.stdout];
    }),
  );
  return {
    source,
    git: hash(JSON.stringify([states, modules])),
    dirty: await changedRepositoryPaths(root, modules),
  };
}

function sourceRevision(baseline: {
  git: string;
  source: Record<string, string | null>;
}): string {
  return hash(
    JSON.stringify([
      baseline.git,
      Object.entries(baseline.source).sort(([a], [b]) => a.localeCompare(b)),
    ]),
  );
}

export async function beginSkillStage(
  root: string,
  id: string,
  revision: string,
  owner: number,
  paths: string[] = [],
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  if (item.revision !== revision || item.state.status !== "ready")
    throw new Error("Show the current ready work item before starting");
  if (item.state.questions?.some(({ answers }) => !answers.length))
    throw new Error("Necessary user input is still open");
  if (item.state.intent === "capture")
    throw new Error("Intake requires explicit progression");
  if (["intake", "completed", "planning"].includes(item.state.step))
    throw new Error("Use the dedicated capture or planning commands");
  const settings = project.metadata?.skillWorkflow;
  const definition = selectSkillDefinition(settings, item.state.workflow);
  const step = definition.steps.find((entry) => entry.id === item.state.step);
  if (!step || (step.kind !== "read" && step.kind !== "write"))
    throw new Error("Step is unavailable");
  if (
    step.kind === "write" &&
    definition.steps.some(({ id }) => id === "planning") &&
    !skillPlanBinding(item.state).current
  )
    throw new Error(
      "Implementation requires a bound plan decision for the current plan",
    );
  if (step.kind === "read" && paths.length)
    throw new Error("A read-only stage cannot claim source writes");
  const ownerIdentity = await processIdentity(owner);
  if (!ownerIdentity) throw new Error("Stage owner is unavailable");
  const selectedPaths = [
    ...new Set(
      await Promise.all(paths.map((path) => writableSourcePath(root, path))),
    ),
  ];
  const baseline = await snapshot(root);
  if (
    step.id === "security" &&
    item.state.intent === "workflow" &&
    definition.steps.some(({ id, next }) => id === "qa" && next === "security")
  ) {
    const review = item.state.results?.at(-1);
    if (
      review?.step !== "qa" ||
      review.outcome !== "pass" ||
      review.source !== sourceRevision(baseline)
    )
      throw new Error(
        "Current QA evidence is required. Reconcile and rerun QA.",
      );
  }
  const prior = item.state.results?.findLast(
    ({ step, outputs }) => step === "implementation" && outputs,
  )?.outputs;
  if (
    paths.some(
      (path) =>
        baseline.dirty.includes(path) &&
        (!prior ||
          !Object.hasOwn(prior, path) ||
          prior[path] !== (baseline.source[path] ?? null)),
    )
  )
    throw new Error(
      "A requested source path already has edits; preserve them before starting",
    );
  const lock = lockSchema.parse({
    token: randomUUID(),
    id,
    revision,
    metadata: skillGuard(project, skillMetadataPath).expectedHash,
    pid: owner,
    identity: ownerIdentity,
    host: hostname(),
    step: step.id,
    mode: item.state.mode ?? settings?.mode ?? "grilling",
    kind: step.kind,
    source: baseline.source,
    git: baseline.git,
    paths: selectedPaths,
  });
  await applyOperation(root, {
    changes: [
      ...skillLockGuards().filter(({ path }) => path !== skillStageLockPath),
      skillGuard(project, skillMetadataPath),
      skillGuard(project, item.record.file),
      ...skillGroupGuards(project, item.state),
      {
        path: skillStageLockPath,
        expectedHash: null,
        content: `${JSON.stringify(lock)}\n`,
      },
    ],
  });
  return { token: lock.token, step, mode: lock.mode };
}

async function owned(root: string, token: string, recovery = false) {
  const project = await readSkillProject(root);
  const raw = project.files.get(skillStageLockPath);
  if (!raw) throw new Error("No skill stage is active");
  const lock = lockSchema.parse(JSON.parse(raw.toString()));
  if (lock.token !== token || lock.host !== hostname())
    throw new Error("Skill stage ownership mismatch");
  const alive = (await processIdentity(lock.pid)) === lock.identity;
  if (recovery ? alive : !alive)
    throw new Error(
      recovery ? "Owner is still active" : "Stage owner stopped; use recovery",
    );
  const item = skillWorkRecord(project, lock.id);
  if (
    item.revision !== lock.revision ||
    skillGuard(project, skillMetadataPath).expectedHash !== lock.metadata
  )
    throw new Error("Stage inputs changed");
  skillGroupGuards(project, item.state);
  return { project, item, lock, raw };
}

export async function finishSkillStage(
  root: string,
  token: string,
  by: string,
  input: unknown,
) {
  return settleSkillStage(root, token, by, input, false);
}

async function settleSkillStage(
  root: string,
  token: string,
  by: string,
  input: unknown,
  recovery: boolean,
) {
  const report = reportSchema.parse(input);
  if (report.outcome === "pass" && report.checks.some(({ passed }) => !passed))
    throw new Error("Passing stages need passing checks");
  const {
    project,
    item,
    lock,
    raw: initialLock,
  } = await owned(root, token, recovery);
  await Promise.all(lock.paths.map((path) => writableSourcePath(root, path)));
  let raw = initialLock;
  let baseline = await snapshot(root);
  if (!lock.commitIntent && baseline.git !== lock.git)
    throw new Error("Git baseline changed during the stage");
  const changed = [
    ...new Set([...Object.keys(lock.source), ...Object.keys(baseline.source)]),
  ].filter((path) => lock.source[path] !== baseline.source[path]);
  if (changed.some((path) => !lock.paths.includes(path)))
    throw new Error("Source outside this stage's scope changed");
  const sourceOnly = (snapshot: { source: Record<string, string | null> }) =>
    hash(
      JSON.stringify(
        Object.entries(snapshot.source).sort(([a], [b]) => a.localeCompare(b)),
      ),
    );
  let commits: { path: string; commit: string }[] = [];
  if (lock.commitIntent || report.commitMessage) {
    if (lock.kind !== "write" || report.outcome !== "pass")
      throw new Error("Only a passing implementation may commit");
    const originalReport = JSON.parse(JSON.stringify(report)) as z.infer<
      typeof reportSchema
    >;
    if (
      lock.commitIntent &&
      (JSON.stringify(lock.finishReport) !== JSON.stringify(originalReport) ||
        by !== lock.finishBy)
    )
      throw new Error("Report changed after the commit was prepared");
    const save = async (intent: z.infer<typeof skillGitIntentSchema>) => {
      const next = Buffer.from(
        `${JSON.stringify({ ...lock, commitIntent: intent, finishReport: originalReport, finishBy: by })}\n`,
      );
      await applyOperation(root, {
        changes: [
          skillGuard(project, skillMetadataPath),
          ...skillGroupGuards(project, item.state),
          skillGuard(project, item.record.file),
          {
            path: skillStageLockPath,
            expectedHash: hash(raw),
            content: next.toString(),
          },
        ],
      });
      raw = next;
    };
    const intent =
      lock.commitIntent ??
      (await prepareSkillGit(
        root,
        changed,
        report.commitMessage ?? "",
        sourceOnly(baseline),
      ));
    if (!lock.commitIntent) await save(intent);
    commits = await commitSkillPaths(
      root,
      token,
      lock.id,
      intent,
      save,
      async () => {
        await owned(root, token, recovery);
        for (const path of lock.paths) await writableSourcePath(root, path);
        if (sourceOnly(await snapshot(root)) !== intent.source)
          throw new Error("Source changed after the skill commit was prepared");
      },
    );
    baseline = await snapshot(root);
    if (sourceOnly(baseline) !== intent.source)
      throw new Error("Source changed while committing");
  }
  const definition = selectSkillDefinition(
    project.metadata?.skillWorkflow,
    item.state.workflow,
  );
  const step = definition.steps.find((entry) => entry.id === lock.step);
  if (!step) throw new Error("Stage definition changed");
  const state = item.state;
  if (report.outcome === "questions") {
    if (lock.mode === "auto" || !report.questions?.length || changed.length)
      throw new Error(
        "Only Grilling may pause an unchanged stage for questions",
      );
    state.questions = [
      ...(state.questions ?? []),
      ...report.questions.map((question) => ({
        ...question,
        id: randomUUID(),
        answers: [],
      })),
    ];
    state.status = "waiting";
    state.activity.push(skillEvent("result", by, { text: report.summary }));
    await applyOperation(root, {
      changes: [
        skillGuard(project, skillMetadataPath),
        ...skillGroupGuards(project, item.state),
        writeSkillWork(item.record, state),
        { path: skillStageLockPath, expectedHash: hash(raw), content: null },
      ],
    });
    return { step: state.step, status: state.status };
  }
  const source = sourceRevision(baseline);
  const repeat = state.results
    ?.slice(state.retryStart ?? 0)
    .some(
      (result) =>
        result.step === lock.step &&
        result.outcome === "findings" &&
        result.source === source &&
        result.summary === report.summary,
    );
  const attempts =
    state.results
      ?.slice(state.retryStart ?? 0)
      .filter(
        ({ step, outcome }) => step === lock.step && outcome === "findings",
      ).length ?? 0;
  const limitReached = report.outcome === "findings" && attempts >= 2;
  const current = lock.step;
  if (report.idea && current === "idea") state.idea = report.idea;
  state.results = [
    ...(state.results ?? []),
    {
      step: current,
      at: new Date().toISOString(),
      by,
      revision: item.revision,
      source,
      ...(lock.kind === "write"
        ? {
            outputs: Object.fromEntries(
              lock.paths.map((path) => [path, baseline.source[path] ?? null]),
            ),
          }
        : {}),
      ...(commits.length ? { commits } : {}),
      outcome: report.outcome,
      summary: report.summary,
      checks: report.checks,
      skills: report.skills,
    },
  ];
  if (
    report.outcome === "blocked" ||
    ((repeat || limitReached) && state.intent === "workflow")
  ) {
    state.status = "blocked";
  } else if (state.stopAt === current || state.intent === "step") {
    state.step = "completed";
    state.status = "completed";
  } else if (report.outcome === "pass") {
    if (!step.next) throw new Error("No success transition configured");
    state.step = step.next;
    state.status = state.step === "completed" ? "completed" : "ready";
  } else {
    if (!report.rework || !step.rework.includes(report.rework))
      throw new Error("Choose a configured rework step");
    state.step = report.rework;
    state.status = "ready";
    if (state.step === "idea" || state.step === "planning") {
      delete state.plan;
      delete state.decision;
    }
  }
  state.activity.push(
    skillEvent(state.step === current ? "result" : "moved", by, {
      text: limitReached
        ? `Rework limit reached. ${report.summary}`
        : report.summary,
      from: current,
      to: state.step,
    }),
  );
  await applyOperation(root, {
    changes: [
      skillGuard(project, skillMetadataPath),
      ...skillGroupGuards(project, item.state),
      writeSkillWork(item.record, state),
      { path: skillStageLockPath, expectedHash: hash(raw), content: null },
    ],
  });
  return { step: state.step, status: state.status };
}

export async function recoverSkillStage(
  root: string,
  token: string,
  by: string,
) {
  const { project, item, raw, lock } = await owned(root, token, true);
  if (lock.commitIntent) {
    if (!lock.finishBy || !lock.finishReport)
      throw new Error("Missing prepared commit result");
    return settleSkillStage(
      root,
      token,
      lock.finishBy,
      lock.finishReport,
      true,
    );
  }
  item.state.status = "blocked";
  item.state.activity.push(
    skillEvent("blocked", by, {
      text: "Previous owner stopped; review any source changes before retrying",
    }),
  );
  await applyOperation(root, {
    changes: [
      skillGuard(project, skillMetadataPath),
      writeSkillWork(item.record, item.state),
      { path: skillStageLockPath, expectedHash: hash(raw), content: null },
    ],
  });
}

/** Recheck a completed or parked task against the files its implementation touched. */
export async function reconcileSkillWork(
  root: string,
  id: string,
  revision: string,
  by: string,
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  if (item.revision !== revision)
    throw new Error("Work changed; refresh before reconciliation");
  const latest = item.state.results?.at(-1);
  if (!latest) return { changed: false, paths: [] };
  const baseline = await snapshot(root);
  const current = sourceRevision(baseline);
  const outputs = item.state.results?.findLast(
    ({ outputs }) => outputs !== undefined,
  )?.outputs;
  const paths = Object.entries(outputs ?? {})
    .filter(([path, digest]) => (baseline.source[path] ?? null) !== digest)
    .map(([path]) => path);
  if (
    latest.source === current ||
    (outputs && !paths.length && item.state.step !== "security")
  )
    return { changed: false, paths: [] };
  const state = item.state;
  const definition = selectSkillDefinition(
    project.metadata?.skillWorkflow,
    state.workflow,
  );
  const resume =
    definition.steps.find(({ id }) => id === "qa")?.id ??
    definition.steps.find(
      ({ kind, id }) => kind === "read" && id !== "planning",
    )?.id;
  if (!resume)
    throw new Error("Choose a review step to reconcile this workflow");
  state.activity.push(
    skillEvent("moved", by, {
      from: state.step,
      to: resume,
      text: paths.length
        ? `Source changed: ${paths.join(", ")}`
        : "Source baseline changed",
    }),
  );
  state.step = resume;
  state.status = "ready";
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      skillGuard(project, skillMetadataPath),
      writeSkillWork(item.record, state),
    ],
  });
  return { changed: true, paths };
}
