import { randomUUID } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "vitest";
import { runCli } from "../src/cli.ts";
import { hash } from "../src/lifecycle.ts";
import { checkProject } from "../src/project.ts";
import { parseRecord, serializeRecord } from "../src/records.ts";
import { saveSkillPlan } from "../src/skill-planning.ts";
import {
  adoptSkillWorkflow,
  captureWork,
  commentOnWork,
  initializeSkillProject,
  listWork,
  previewSkillWorkflow,
  setProjectMode,
} from "../src/skill-workflow.ts";
import { skillWorkSchema } from "../src/skill-workflow-schema.ts";
import { materialize } from "./helpers.ts";

test("the public brief is read-only, bounded, and keeps a Planning-only ticket stopped", async () => {
  const root = await materialize();
  const { revision: adoption } = await previewSkillWorkflow(root);
  await adoptSkillWorkflow(root, adoption, "grilling");
  const task = await captureWork(root, {
    by: "Dev",
    text: "Full original request marker",
    title: '📦"\\\n'.repeat(2_000),
    mode: "auto",
    intent: "plan",
  });
  const sibling = await captureWork(root, {
    by: "Dev",
    text: "Sibling marker",
  });
  const path = `.voidra/backlog/${task.id}.md`;
  const raw = await readFile(join(root, path));
  await saveSkillPlan(root, task.id, hash(raw), "Dev", {
    requirements: "Retain CSV headings",
    approach: "Reuse the current exporter",
    acceptance: ["Empty exports still carry headings"],
  });
  await commentOnWork(root, task.id, "Full comment marker", "Dev");
  const record = parseRecord(path, await readFile(join(root, path)));
  const state = skillWorkSchema.parse(record.data.skillWork);
  const finalEvent = state.activity.at(-1);
  if (!finalEvent) throw new Error("Missing activity");
  state.activity.push(
    ...Array.from({ length: 100 }, () => ({ ...finalEvent, id: randomUUID() })),
  );
  await writeFile(
    join(root, path),
    serializeRecord(record, { ...record.data, skillWork: state }),
  );
  const snapshot = async () => {
    const entries = await readdir(join(root, ".voidra"), {
      recursive: true,
      withFileTypes: true,
    });
    return Object.fromEntries(
      await Promise.all(
        entries
          .filter((entry) => entry.isFile())
          .map(async (entry) => {
            const file = join(entry.parentPath, entry.name);
            return [file, hash(await readFile(file))];
          }),
      ),
    );
  };
  const before = await snapshot();
  const cli = (...args: string[]) =>
    runCli(["task", ...args, "--project", root]);
  expect((await cli("brief", "idea-000000")).exitCode).not.toBe(0);
  expect((await cli("brief", "act-000000")).exitCode).not.toBe(0);
  for (const flags of [[], ["--json"]]) {
    const result = await cli("brief", task.id, ...flags);
    expect(result).toMatchObject({ exitCode: 0, stderr: "" });
    expect(Buffer.byteLength(result.stdout, "utf8")).toBeLessThanOrEqual(2_048);
    expect(result.stdout).toContain(task.id);
    expect(result.stdout).toContain(before[join(root, path)]);
    expect(result.stdout).toContain(`task show ${task.id}`);
    for (const privateText of [
      root,
      sibling.id,
      "Full original request marker",
      "Full comment marker",
      "\uFFFD",
    ]) {
      expect(result.stdout).not.toContain(privateText);
    }
    expect(result.stdout).not.toMatch(
      /\\u[dD][89aAbB][0-9a-fA-F]{2}(?!\\u[dD][cCdDeEfF][0-9a-fA-F]{2})/,
    );
    if (flags.length) {
      expect(JSON.parse(result.stdout)).toMatchObject({
        id: task.id,
        revision: before[join(root, path)],
        mode: "auto",
        intent: "plan",
        step: "planning",
        status: "idle",
        stopAt: "planning",
        approval: { state: "none" },
        next: { action: "stop", reason: expect.any(String) },
      });
    }
  }
  expect((await cli("show", task.id, "--json")).stdout).toContain(
    "Full comment marker",
  );
  expect((await cli("brief", task.id)).stdout).toMatch(/planning/i);
  expect(await snapshot()).toEqual(before);
});

test("fresh skill projects capture uncategorized work even with Auto selected", async () => {
  const root = await materialize(new Map());
  await initializeSkillProject(root, "Notebook", "auto");
  const work = await captureWork(root, { text: "Better exports?", by: "Dev" });
  expect(work).toMatchObject({
    step: "intake",
    intent: "capture",
    status: "idle",
  });
  const review = await captureWork(root, {
    text: "Review export permissions",
    by: "Dev",
    step: "security",
    mode: "grilling",
  });
  expect(review).toMatchObject({
    step: "security",
    intent: "step",
    stopAt: "security",
    status: "ready",
    mode: "grilling",
  });
  await commentOnWork(root, work.id, "Consider empty files", "Dev");
  expect(
    (await listWork(root)).items
      .find((item) => item.id === work.id)
      ?.activity.map((event) => event.kind),
  ).toEqual(["captured", "comment"]);
  expect((await checkProject(root)).metadata?.skillWorkflow?.mode).toBe("auto");
  expect((await checkProject(root)).diagnostics).toEqual([]);
});

test("adoption checks an exact revision and preserves existing actions", async () => {
  const root = await materialize();
  const path = join(root, ".voidra/actions/act-000000/action.md");
  const before = await readFile(path);
  const preview = await previewSkillWorkflow(root);
  await expect(
    adoptSkillWorkflow(root, "0".repeat(64), "grilling"),
  ).rejects.toThrow(/changed/);
  await adoptSkillWorkflow(root, preview.revision, "grilling");
  await setProjectMode(root, "auto");
  expect(await readFile(path)).toEqual(before);
  expect((await checkProject(root)).diagnostics).toEqual([]);
});

test("groups intake in list order and keeps mixed answers separate from future work", async () => {
  const {
    answerSkillQuestion,
    groupIntake,
    saveSkillPlan,
    saveSkillQuestions,
  } = await import("../src/skill-planning.ts");
  const root = await materialize(new Map());
  await initializeSkillProject(root, "Notebook", "auto");
  const first = await captureWork(root, { text: "Exports", by: "Dev" });
  await captureWork(root, { text: "Themes", by: "Dev" });
  const intake = await listWork(root);
  const group = await groupIntake(root, {
    revision: intake.revision,
    members: [intake.items.findIndex(({ id }) => id === first.id) + 1],
    by: "Dev",
    capture: "Printing",
    mode: "grilling",
  });
  await captureWork(root, { text: "Late arrival", by: "Dev" });
  const item = async () => {
    const found = (await listWork(root)).items.find(
      ({ id }) => id === group.id,
    );
    if (!found) throw new Error("Missing group");
    return found;
  };
  expect((await item()).group?.map(({ id }) => id)).toEqual(
    group.group.map(({ id }) => id),
  );
  const [question] = await saveSkillQuestions(
    root,
    group.id,
    (await item()).revision,
    "Agent",
    [
      {
        text: "Which formats?",
        why: "Scope",
        options: ["CSV", "PDF"],
        selection: "many",
      },
    ],
  );
  if (!question) throw new Error("Missing question");
  const brief = await runCli([
    "task",
    "brief",
    group.id,
    "--project",
    root,
    "--json",
  ]);
  expect(brief.exitCode).toBe(0);
  expect(JSON.parse(brief.stdout)).toMatchObject({
    step: "planning",
    status: "waiting",
    next: { action: "await-user-input" },
  });
  expect(brief.stdout).toContain(question.id);
  const answer = await answerSkillQuestion(
    root,
    group.id,
    question.id,
    (await item()).revision,
    "Dev",
    {
      selections: ["CSV", "PDF"],
      text: "Include headings",
      future: [{ text: "Add Excel later" }],
    },
  );
  expect(answer.future).toHaveLength(1);
  expect((await item()).questions?.[0]?.answers[0]).toMatchObject({
    selections: ["CSV", "PDF"],
    text: "Include headings",
    reuseGlobally: false,
  });
  await saveSkillPlan(root, group.id, (await item()).revision, "Agent", {
    requirements: "CSV and PDF",
    approach: "Reuse the exporter",
    acceptance: ["Exports include headings"],
    members: group.group.map(({ id }) => ({
      id,
      acceptance: ["Works for the requested item"],
    })),
  });
  expect(await item()).toMatchObject({
    step: "planning",
    status: "idle",
    stopAt: "planning",
  });
  expect(
    (await listWork(root)).items.find(({ id }) => id === answer.future[0]?.id),
  ).toMatchObject({ step: "intake", status: "idle" });
});

test("capture survives stale group selection and an identical retry reuses the group", async () => {
  const { groupIntake } = await import("../src/skill-planning.ts");
  const root = await materialize(new Map());
  await initializeSkillProject(root, "Notebook");
  await captureWork(root, { by: "Dev", text: "Initial" });
  const first = await listWork(root);
  await captureWork(root, { by: "Dev", text: "Concurrent addition" });
  const request = "10000000-0000-4000-8000-000000000001";
  await expect(
    groupIntake(root, {
      by: "Dev",
      revision: first.revision,
      members: "all",
      request,
      capture: "Preserve me",
    }),
  ).rejects.toThrow(/reload/);
  const after = await listWork(root);
  expect(
    after.items.filter(({ title }) => title === "Preserve me"),
  ).toHaveLength(1);
  const revision = hash(
    JSON.stringify(
      after.items
        .filter(({ title }) => title !== "Preserve me")
        .map(({ id, revision }) => [id, revision]),
    ),
  );
  const result = await groupIntake(root, {
    by: "Dev",
    revision,
    members: "all",
    request,
    capture: "Preserve me",
  });
  await captureWork(root, { by: "Dev", text: "Later" });
  expect(
    await groupIntake(root, {
      by: "Dev",
      revision,
      members: "all",
      request,
      capture: "Preserve me",
    }),
  ).toEqual(result);
  expect(result.group).toHaveLength(3);
});
