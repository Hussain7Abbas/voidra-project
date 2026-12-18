import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import {
  answerSkillQuestion,
  applyOperation,
  authorizeSkillPlan,
  captureWork,
  checkProject,
  hash,
  initializeSkillProject,
  listWork,
  recoverOperation,
  resumeSkillWork,
  saveSkillDefinition,
  saveSkillPlan,
  saveSkillQuestions,
  selectSkillDefinition,
  skillMetadataPath,
  skillStageLockPath,
} from "voidra";
import { runCli } from "../../../packages/voidra/src/cli.ts";
import { installedSkillInventory } from "../src/skill-inventory.ts";
import {
  findSkillRules,
  promoteSkillAnswer,
  revokeSkillRule,
} from "../src/skill-memory.ts";
import {
  beginSkillStage,
  finishSkillStage,
  reconcileSkillWork,
  recoverSkillStage,
} from "../src/skill-stage.ts";

const pass = {
  summary: "Checked",
  outcome: "pass",
  checks: [
    { name: "Behavior", passed: true, evidence: "Fixture assertion passed" },
  ],
};
const finding = {
  summary: "Empty receipts broken",
  outcome: "findings",
  checks: [
    { name: "Empty receipts", passed: false, evidence: "Empty array missing" },
  ],
};
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "voidra-stage-"));
  const project = join(root, "project");
  const home = join(root, "home");
  await mkdir(project);
  await mkdir(home);
  await initializeSkillProject(project, "Notebook", "auto");
  return { root, project, home };
}

test("stale plan blocks stage ownership and can be reopened once on the same task", async () => {
  const { root, project } = await fixture();
  try {
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: project, encoding: "utf8" }).trim();
    git("init", "-q", "-b", "develop");
    git("config", "user.name", "Fixture Developer");
    git("config", "user.email", "fixture@example.test");
    const source = join(project, "export.ts");
    await writeFile(source, 'export const header = "";\n');
    git("add", "export.ts");
    git("commit", "-qm", "chore: initialize fixture");
    git("tag", "baseline");

    const task = await captureWork(project, {
      by: "Dev",
      text: "Update the CSV header",
      intent: "workflow",
      step: "planning",
      mode: "grilling",
    });
    const other = await captureWork(project, {
      by: "Dev",
      text: "Check export",
      step: "qa",
    });
    const cli = (...args: string[]) =>
      runCli(["task", ...args, "--project", project, "--json"]);
    const item = async (id = task.id) => {
      const found = (await listWork(project)).items.find(
        (entry) => entry.id === id,
      );
      if (!found) throw new Error("Missing task");
      return found;
    };
    const plan = {
      requirements: "Set the header to receipt_id",
      approach: "Update the CSV header constant",
      acceptance: ["The CSV header matches the requirement"],
    };
    const start = (revision: string) =>
      beginSkillStage(project, task.id, revision, process.pid, ["export.ts"]);
    const reopen = (revision: string) =>
      cli("plan", task.id, "--revision", revision);
    await saveSkillPlan(
      project,
      task.id,
      (await item()).revision,
      "Agent",
      plan,
    );
    const waiting = await cli("brief", task.id);
    await authorizeSkillPlan(
      project,
      task.id,
      (await item()).revision,
      "Fixture owner",
    );
    const approved = await item();
    const prior = approved.decision;
    if (!prior || !approved.plan) throw new Error("Missing approved plan");
    const currentBrief = await cli("brief", task.id);
    expect((await reopen(approved.revision)).exitCode).not.toBe(0);

    const path = join(project, ".voidra", "backlog", `${task.id}.md`);
    const beforeEdit = await readFile(path, "utf8");
    await writeFile(path, beforeEdit.replace("receipt_id", "order_id"));
    const stale = await item();
    expect(stale.revision).not.toBe(approved.revision);
    expect(stale.plan?.requirements).toBe("Set the header to order_id");
    const snapshot = async () => ({
      task: await readFile(path),
      source: await readFile(source),
      head: git("rev-parse", "HEAD"),
      index: await readFile(join(project, ".git", "index")),
      tags: git("show-ref", "--tags"),
    });
    const before = await snapshot();
    await expect(start(approved.revision)).rejects.toThrow(
      /current ready work item/,
    );
    const fullRecord = await cli("show", task.id);
    expect(fullRecord.exitCode).toBe(0);
    const { revision: shownRevision } = JSON.parse(fullRecord.stdout);
    expect(shownRevision).toBe(stale.revision);
    await expect(start(shownRevision)).rejects.toThrow(
      /bound plan decision|approval/i,
    );
    expect(await snapshot()).toEqual(before);
    await expect(
      readFile(join(project, skillStageLockPath)),
    ).rejects.toMatchObject({ code: "ENOENT" });
    const staleBrief = await cli("brief", task.id);

    const lock = await beginSkillStage(
      project,
      other.id,
      (await item(other.id)).revision,
      process.pid,
    );
    const busyBrief = await cli("brief", task.id);
    expect((await reopen(stale.revision)).exitCode).not.toBe(0);
    expect(await snapshot()).toEqual(before);
    await finishSkillStage(project, lock.token, "Agent", pass);

    const file = ".voidra/README.md";
    const guide = await readFile(join(project, file), "utf8");
    const pendingId = "op-000000";
    await expect(
      applyOperation(
        project,
        {
          id: pendingId,
          changes: [
            {
              path: file,
              expectedHash: hash(guide),
              content: `${guide}\nInterrupted change\n`,
            },
          ],
        },
        {
          checkpoint: (point) => {
            if (point === "journal-prepared")
              throw new Error("Fixture interruption");
          },
        },
      ),
    ).rejects.toThrow("Fixture interruption");
    const pendingBrief = await cli("brief", task.id);
    expect((await reopen(stale.revision)).exitCode).not.toBe(0);
    expect(await snapshot()).toEqual(before);
    await recoverOperation(project, pendingId, { rollback: true });

    expect((await reopen(approved.revision)).exitCode).not.toBe(0);
    const attempts = await Promise.all([
      reopen(stale.revision),
      reopen(stale.revision),
    ]);
    expect(attempts.filter(({ exitCode }) => exitCode === 0)).toHaveLength(1);
    const reopened = await item();
    expect(reopened).toMatchObject({
      id: task.id,
      text: approved.text,
      intent: approved.intent,
      mode: approved.mode,
      workflow: approved.workflow,
      step: "planning",
      status: "ready",
      approvalHistory: [prior],
    });
    expect(reopened.stopAt).toBeUndefined();
    expect(reopened.decision).toBeUndefined();
    expect((await reopen(reopened.revision)).exitCode).not.toBe(0);
    expect(await item()).toEqual(reopened);
    const revised = { ...plan, requirements: "Set the header to order_id" };
    await saveSkillPlan(project, task.id, reopened.revision, "Agent", revised);
    await authorizeSkillPlan(
      project,
      task.id,
      (await item()).revision,
      "Fixture owner",
    );
    const reapproved = await item();
    expect(reapproved).toMatchObject({
      approvalHistory: [prior],
      decision: {
        by: "Fixture owner",
        authority: "user",
        revision: hash(JSON.stringify(reapproved.plan)),
      },
    });
    expect(reapproved.decision?.revision).not.toBe(prior.revision);
    const revisedFullRecord = await cli("show", task.id);
    expect(revisedFullRecord.exitCode).toBe(0);
    const resumed = await start(JSON.parse(revisedFullRecord.stdout).revision);
    expect(resumed).toMatchObject({
      step: { id: "implementation", kind: "write" },
      mode: "grilling",
    });
    await finishSkillStage(project, resumed.token, "Agent", pass);

    expect(waiting.exitCode).toBe(0);
    expect(JSON.parse(waiting.stdout)).toMatchObject({
      approval: { state: "required" },
      next: { action: "approve-plan" },
    });
    expect(currentBrief.exitCode).toBe(0);
    expect(JSON.parse(currentBrief.stdout)).toMatchObject({
      id: task.id,
      revision: approved.revision,
      approval: {
        state: "current",
        planRevision: prior.revision,
        approvedRevision: prior.revision,
      },
    });
    expect(staleBrief.exitCode).toBe(0);
    expect(JSON.parse(staleBrief.stdout)).toMatchObject({
      id: task.id,
      revision: stale.revision,
      approval: {
        state: "stale",
        planRevision: hash(JSON.stringify(stale.plan)),
        approvedRevision: prior.revision,
      },
      next: { action: "reopen-planning" },
    });
    expect(busyBrief.exitCode).toBe(0);
    expect(JSON.parse(busyBrief.stdout)).toMatchObject({
      next: { action: "recover-or-wait" },
    });
    expect(busyBrief.stdout).not.toContain(lock.token);
    expect(pendingBrief.exitCode).toBe(0);
    expect(JSON.parse(pendingBrief.stdout)).toMatchObject({
      next: { action: "recover-or-wait" },
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("Auto advances only authorized work and rechecks a returned implementation", async () => {
  const { root, project } = await fixture();
  try {
    const captured = await captureWork(project, {
      text: "Support empty receipts",
      by: "Dev",
      intent: "workflow",
    });
    async function read() {
      const item = (await listWork(project)).items.find(
        ({ id }) => id === captured.id,
      );
      if (!item) throw new Error("Missing work");
      return item;
    }
    async function stage(paths: string[] = []) {
      return beginSkillStage(
        project,
        captured.id,
        (await read()).revision,
        process.pid,
        paths,
      );
    }
    const idea = await stage();
    await expect(recoverSkillStage(project, idea.token, "Dev")).rejects.toThrow(
      /still active/,
    );
    await finishSkillStage(project, idea.token, "Agent", {
      ...pass,
      idea: "Export retains headers for empty data",
    });
    await saveSkillPlan(
      project,
      captured.id,
      (await read()).revision,
      "Agent",
      {
        requirements: "Empty receipt reports contain headers",
        approach: "Use header array",
        acceptance: ["Report with zero receipts has headers"],
      },
    );
    await authorizeSkillPlan(
      project,
      captured.id,
      (await read()).revision,
      "Agent",
      "Original request and fixture rules",
    );
    const implementation = await stage(["receipt.ts"]);
    await writeFile(
      join(project, "receipt.ts"),
      "export const receipt = [];\n",
    );
    await finishSkillStage(project, implementation.token, "Agent", pass);
    const qa = await stage();
    await finishSkillStage(project, qa.token, "Agent", {
      ...finding,
      rework: "implementation",
    });
    const repair = await stage(["receipt.ts"]);
    await writeFile(
      join(project, "receipt.ts"),
      'export const receipt = ["total"];\n',
    );
    await finishSkillStage(project, repair.token, "Agent", pass);
    const verified = await stage();
    await finishSkillStage(project, verified.token, "Agent", pass);
    await writeFile(
      join(project, "receipt.ts"),
      'export const receipt = ["total", "currency"];\n',
    );
    await expect(stage()).rejects.toThrow(/Current QA evidence/);
    await reconcileSkillWork(
      project,
      captured.id,
      (await read()).revision,
      "Dev",
    );
    expect((await read()).step).toBe("qa");
    const rechecked = await stage();
    await finishSkillStage(project, rechecked.token, "Agent", pass);
    const security = await stage();
    expect(
      await finishSkillStage(project, security.token, "Agent", pass),
    ).toEqual({ step: "completed", status: "completed" });
    expect((await read()).results?.map(({ step }) => step)).toEqual([
      "idea",
      "implementation",
      "qa",
      "implementation",
      "qa",
      "qa",
      "security",
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("direct review uses its scoped source baseline and leaves findings visible", async () => {
  const { root, project } = await fixture();
  try {
    const path = join(project, "checkout.ts");
    await writeFile(path, "export const checkout = [];\n");
    const request = await captureWork(project, {
      by: "Dev",
      text: "Test checkout",
      intent: "step",
      step: "qa",
    });
    const item = (await listWork(project)).items[0];
    if (!item) throw new Error("Missing work");
    const stage = await beginSkillStage(
      project,
      request.id,
      item.revision,
      process.pid,
    );
    await writeFile(path, "changed\n");
    await expect(
      finishSkillStage(project, stage.token, "Agent", finding),
    ).rejects.toThrow(/scope changed/);
    await writeFile(path, "export const checkout = [];\n");
    await finishSkillStage(project, stage.token, "Agent", finding);
    expect((await listWork(project)).items[0]?.results?.[0]).toMatchObject({
      step: "qa",
      outcome: "findings",
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("workflow versions pin existing tasks and require valid transitions", async () => {
  const { root, project } = await fixture();
  try {
    const old = await captureWork(project, { by: "Dev", text: "Old request" });
    const metadata = (await checkProject(project)).files.get(skillMetadataPath);
    const revision = hash(metadata ?? "");
    const definition = selectSkillDefinition();
    const steps = definition.steps.map((step) => ({
      ...step,
      label: step.id === "qa" ? "Verify" : step.label,
    }));
    const changed = await saveSkillDefinition(project, revision, {
      name: "Custom",
      steps,
    });
    const next = await captureWork(project, {
      by: "Dev",
      text: "Test checkout",
      intent: "step",
      step: "qa",
    });
    expect(old.workflow).toBe("standard");
    expect(next.workflow).toBe(changed.id);
    await expect(
      saveSkillDefinition(project, revision, definition),
    ).rejects.toThrow(/changed/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("memory requires opt-in, respects project scope and deduplicates concurrent promotions", async () => {
  const { root, project, home } = await fixture();
  try {
    await mkdir(join(project, ".agents/skills/format-code"), {
      recursive: true,
    });
    await writeFile(
      join(project, ".agents/skills/format-code/SKILL.md"),
      "---\nname: format-code\ndescription: Format the selected file\n---\nUse the project formatter.\n",
    );
    await mkdir(join(home, ".codex/skills/text-tools"), { recursive: true });
    await writeFile(
      join(home, ".codex/skills/text-tools/SKILL.md"),
      "---\nname: text-tools\ndescription: Inspect text fixtures\n---\nCheck the encoding.\n",
    );
    expect(await installedSkillInventory(project, home, "codex")).toMatchObject(
      [
        { name: "format-code", scope: "project" },
        { name: "text-tools", scope: "user" },
      ],
    );
    const task = await captureWork(project, {
      by: "Dev",
      text: "Plan formatting",
      intent: "plan",
    });
    const revision = async () =>
      (await listWork(project)).items.find(({ id }) => id === task.id)
        ?.revision ?? "";
    const [question] = await saveSkillQuestions(
      project,
      task.id,
      await revision(),
      "Agent",
      [
        {
          text: "Which formatter?",
          why: "Style",
          selection: "one",
          options: ["Biome"],
        },
      ],
    );
    if (!question) throw new Error("Missing question");
    const projectId = (await checkProject(project)).metadata?.project.id ?? "";
    const scope = { kind: "project", project: projectId };
    await expect(
      promoteSkillAnswer(project, home, task.id, question.id, scope),
    ).rejects.toThrow(/no explicit reuse/);
    await answerSkillQuestion(
      project,
      task.id,
      question.id,
      await revision(),
      "Dev",
      { selections: ["Biome"], future: [], reuseGlobally: true },
    );
    const [a, b] = await Promise.all([
      promoteSkillAnswer(project, home, task.id, question.id, scope),
      promoteSkillAnswer(project, home, task.id, question.id, scope),
    ]);
    expect(a).toEqual(b);
    expect(await findSkillRules(home, "different-project")).toEqual([]);
    expect(await findSkillRules(home, projectId)).toEqual([a]);
    await revokeSkillRule(home, a.id, "Dev");
    expect(await findSkillRules(home, projectId)).toEqual([]);
    expect(
      await promoteSkillAnswer(project, home, task.id, question.id, scope),
    ).toEqual(a);
    expect(await findSkillRules(home, projectId)).toEqual([]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a late Grilling question resumes the same stage after a mixed response", async () => {
  const { root, project } = await fixture();
  try {
    const task = await captureWork(project, {
      text: "Review the download behavior",
      by: "Dev",
      intent: "step",
      step: "qa",
      mode: "grilling",
    });
    const current = async () => {
      const value = (await listWork(project)).items.find(
        ({ id }) => id === task.id,
      );
      if (!value) throw new Error("Missing work");
      return value;
    };
    const stage = await beginSkillStage(
      project,
      task.id,
      (await current()).revision,
      process.pid,
    );
    expect(
      await finishSkillStage(project, stage.token, "Agent", {
        ...pass,
        outcome: "questions",
        questions: [
          {
            text: "Which cases?",
            why: "Expected behavior",
            selection: "many",
            options: ["Empty", "Full"],
          },
        ],
      }),
    ).toEqual({ step: "qa", status: "waiting" });
    const waiting = await current();
    expect(waiting.needsUserInput).toBe(true);
    const question = waiting.questions?.[0];
    if (!question) throw new Error("Missing question");
    await answerSkillQuestion(
      project,
      task.id,
      question.id,
      waiting.revision,
      "Dev",
      {
        selections: ["Empty", "Full"],
        text: "Header on both",
        future: [{ text: "Add a very large report test" }],
      },
    );
    const ready = await current();
    expect(ready).toMatchObject({
      step: "qa",
      status: "ready",
      needsUserInput: false,
    });
    const resumed = await beginSkillStage(
      project,
      task.id,
      ready.revision,
      process.pid,
    );
    await finishSkillStage(project, resumed.token, "Agent", pass);
    expect((await current()).status).toBe("completed");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a dead stage owner can be recovered once without overwriting interrupted source", async () => {
  const { root, project } = await fixture();
  try {
    const task = await captureWork(project, {
      text: "Test download",
      by: "Dev",
      intent: "step",
      step: "qa",
    });
    const item = (await listWork(project)).items[0];
    if (!item) throw new Error("Missing work");
    const child = spawn(process.execPath, ["-e", "setInterval(()=>{}, 1000)"], {
      stdio: "ignore",
    });
    if (!child.pid) throw new Error("Could not start an owner");
    let token = "";
    try {
      token = (
        await beginSkillStage(project, task.id, item.revision, child.pid)
      ).token;
    } finally {
      const ended = once(child, "exit");
      child.kill();
      await ended;
    }
    await writeFile(join(project, "source.ts"), "outside edit\n");
    await recoverSkillStage(project, token, "Dev");
    expect((await listWork(project)).items[0]).toMatchObject({
      step: "qa",
      status: "blocked",
    });
    await expect(recoverSkillStage(project, token, "Dev")).rejects.toThrow(
      /No skill stage/,
    );
    const blocked = (await listWork(project)).items[0];
    if (!blocked) throw new Error("Missing blocked item");
    const brief = await runCli([
      "task",
      "brief",
      task.id,
      "--project",
      project,
      "--json",
    ]);
    expect(brief.exitCode).toBe(0);
    expect(JSON.parse(brief.stdout)).toMatchObject({
      status: "blocked",
      next: { action: "resume-blocked" },
    });
    await resumeSkillWork(project, task.id, blocked.revision, "Dev");
    const resumed = (await listWork(project)).items[0];
    expect(resumed).toMatchObject({
      step: "qa",
      status: "ready",
      intent: "step",
      stopAt: "qa",
    });
    expect(await readFile(join(project, "source.ts"), "utf8")).toBe(
      "outside edit\n",
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("an owned skill commit preserves unrelated staging and links the resulting commit", async () => {
  const { root, project } = await fixture();
  try {
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: project, encoding: "utf8" }).trim();
    git("init", "-q", "-b", "develop");
    git("config", "user.name", "Fixture Developer");
    git("config", "user.email", "fixture@example.test");
    await writeFile(join(project, "other.ts"), "export const other = 1;\n");
    git("add", "other.ts");
    git("commit", "-qm", "chore: bootstrap fixture");
    await writeFile(join(project, "other.ts"), "export const other = 2;\n");
    git("add", "other.ts");
    const staged = git("diff", "--cached", "--", "other.ts");
    const task = await captureWork(project, {
      text: "Add a receipt total",
      by: "Dev",
      intent: "workflow",
      step: "planning",
    });
    const revision = async () =>
      (await listWork(project)).items.find(({ id }) => id === task.id)
        ?.revision ?? "";
    await saveSkillPlan(project, task.id, await revision(), "Agent", {
      requirements: "Add a receipt total",
      approach: "Use a small pure function",
      acceptance: ["Code exports the total"],
    });
    await authorizeSkillPlan(
      project,
      task.id,
      await revision(),
      "Agent",
      "Use the user's requested Auto scope",
    );
    const stage = await beginSkillStage(
      project,
      task.id,
      await revision(),
      process.pid,
      ["receipt.ts"],
    );
    await writeFile(join(project, "receipt.ts"), "export const total = 0;\n");
    await finishSkillStage(project, stage.token, "Agent", {
      ...pass,
      commitMessage: "feat: add receipt total",
    });
    expect(
      git("diff-tree", "--no-commit-id", "--name-only", "-r", "HEAD"),
    ).toBe("receipt.ts");
    expect(git("diff", "--cached", "--", "other.ts")).toBe(staged);
    const taskRecord = (await listWork(project)).items.find(
      ({ id }) => id === task.id,
    );
    expect(taskRecord?.results?.[0]?.commits).toEqual([
      { path: "", commit: git("rev-parse", "HEAD") },
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a committed source change is identified and reconciled after an interrupted receipt", async () => {
  const { root, project } = await fixture();
  try {
    const git = (...args: string[]) =>
      execFileSync("git", args, { cwd: project, encoding: "utf8" }).trim();
    git("init", "-q", "-b", "develop");
    git("config", "user.name", "Fixture Developer");
    git("config", "user.email", "fixture@example.test");
    await writeFile(join(project, "source.ts"), "export const value = 1;\n");
    git("add", "source.ts");
    git("commit", "-qm", "chore: initialize fixture");
    await writeFile(join(project, "source.ts"), "export const value = 2;\n");
    const { commitSkillPaths, prepareSkillGit } = await import(
      "../src/skill-stage-git.ts"
    );
    const intent = await prepareSkillGit(
      project,
      ["source.ts"],
      "fix: update value",
      hash("source"),
    );
    const token = "10000000-0000-4000-8000-000000000002";
    const id = "idea-000000";
    await expect(
      commitSkillPaths(
        project,
        token,
        id,
        intent,
        async () => {
          throw new Error("interrupted before receipt");
        },
        async () => {},
      ),
    ).rejects.toThrow(/interrupted before receipt/);
    const first = git("rev-parse", "HEAD");
    const recovered = await commitSkillPaths(
      project,
      token,
      id,
      intent,
      async () => {},
      async () => {},
    );
    expect(recovered).toEqual([{ path: "", commit: first }]);
    expect(git("rev-list", "--count", "HEAD")).toBe("2");
    expect(git("status", "--porcelain", "--", "source.ts")).toBe("");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a custom short workflow can execute its configured first step without a synthetic plan", async () => {
  const { root, project } = await fixture();
  try {
    const metadata = (await checkProject(project)).files.get(skillMetadataPath);
    await saveSkillDefinition(project, hash(metadata ?? ""), {
      name: "Small change",
      steps: [
        {
          id: "intake",
          label: "Intake",
          purpose: "Capture",
          kind: "capture",
          next: "small-fix",
        },
        {
          id: "small-fix",
          label: "Small fix",
          purpose: "Make the requested edit",
          kind: "write",
          next: "completed",
        },
        {
          id: "completed",
          label: "Completed",
          purpose: "Retain the result",
          kind: "complete",
        },
      ],
    });
    const request = await captureWork(project, {
      by: "Dev",
      text: "Write the receipt title",
      intent: "workflow",
    });
    expect(request.step).toBe("small-fix");
    const item = (await listWork(project)).items[0];
    if (!item) throw new Error("Missing work");
    const brief = async () => {
      const result = await runCli([
        "task",
        "brief",
        request.id,
        "--project",
        project,
        "--json",
      ]);
      expect(result.exitCode).toBe(0);
      return JSON.parse(result.stdout);
    };
    expect(await brief()).toMatchObject({
      step: "small-fix",
      status: "ready",
      approval: { state: "none" },
      next: { action: "start-stage" },
    });
    const stage = await beginSkillStage(
      project,
      request.id,
      item.revision,
      process.pid,
      ["title.ts"],
    );
    await writeFile(
      join(project, "title.ts"),
      'export const title = "Receipt";\n',
    );
    expect(await finishSkillStage(project, stage.token, "Agent", pass)).toEqual(
      { step: "completed", status: "completed" },
    );
    expect(await brief()).toMatchObject({
      step: "completed",
      status: "completed",
      next: { action: "stop" },
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
