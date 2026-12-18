import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createId } from "./ids.ts";
import { hash } from "./lifecycle.ts";
import type { ProjectInspection } from "./project.ts";
import {
  parseRecord,
  type RecordDocument,
  serializeRecord,
} from "./records.ts";
import { selectSkillDefinition } from "./skill-definition.ts";
import {
  captureWork,
  inspectWork,
  readSkillProject,
  skillLockGuards,
  skillMetadataPath,
} from "./skill-workflow.ts";
import {
  skillAnswer,
  type skillDefinition,
  skillMode,
  skillPlan,
  skillQuestion,
  skillWorkSchema,
} from "./skill-workflow-schema.ts";
import { applyOperation, type WriteManifest } from "./writer.ts";

type State = z.infer<typeof skillWorkSchema>;
type Change = WriteManifest["changes"][number];
const text = z
  .string()
  .min(1)
  .refine((value) => Boolean(value.trim()), "Must not be blank");

export function skillPlanRevision(plan: z.infer<typeof skillPlan>): string {
  return hash(JSON.stringify(plan));
}

export function skillPlanBinding(state: Pick<State, "plan" | "decision">) {
  const planRevision = state.plan && skillPlanRevision(state.plan);
  const approvedRevision = state.decision?.revision;
  return {
    planRevision,
    approvedRevision,
    current: planRevision !== undefined && planRevision === approvedRevision,
  };
}

export function canReopenStaleSkillPlan(
  state: State,
  definition: z.infer<typeof skillDefinition>,
): boolean {
  if (
    state.status !== "ready" ||
    state.intent !== "workflow" ||
    state.stopAt ||
    state.retryStart !== undefined ||
    !state.plan ||
    !state.decision ||
    skillPlanBinding(state).current ||
    state.results?.some(
      ({ outputs, step }) =>
        outputs !== undefined ||
        definition.steps.some(
          (entry) => entry.id === step && entry.kind === "write",
        ),
    )
  )
    return false;

  let step = definition.steps.find(({ id }) => id === "planning");
  while (step?.next) {
    const next = step.next;
    step = definition.steps.find(({ id }) => id === next);
    if (step?.kind === "write") return step.id === state.step;
  }
  return false;
}

export function skillWorkRecord(project: ProjectInspection, id: string) {
  const path = `.voidra/backlog/${id}.md`;
  const record = project.records.get(path)?.document;
  if (!record?.data.skillWork) throw new Error(`Work item not found: ${id}`);
  return {
    record,
    state: skillWorkSchema.parse(record.data.skillWork),
    revision: hash(record.raw),
  };
}

function limitRevision(actual: string, expected: string) {
  if (actual !== expected)
    throw new Error("Work changed; reload before continuing");
}

export function skillEvent(
  kind: State["activity"][number]["kind"],
  by: string,
  fields: { text?: string; from?: string; to?: string } = {},
) {
  return {
    id: randomUUID(),
    kind,
    by: text.parse(by),
    at: new Date().toISOString(),
    ...fields,
  };
}

export function writeSkillWork(record: RecordDocument, state: State): Change {
  return {
    path: record.file,
    expectedHash: hash(record.raw),
    content: serializeRecord(record, {
      ...record.data,
      skillWork: state,
    }).toString(),
  };
}

function freshWork(id: string, body: string, by: string, state: State): Change {
  const path = `.voidra/backlog/${id}.md`;
  const title = body.trim().split(/\r?\n/)[0]?.slice(0, 120) ?? "New work";
  return {
    path,
    expectedHash: null,
    content: serializeRecord(
      parseRecord(path, "---\n{}\n---\n"),
      {
        id,
        title,
        status: "new",
        createdBy: by,
        createdAt: new Date().toISOString(),
        skillWork: state,
      },
      body,
    ).toString(),
  };
}

export function skillGuard(project: ProjectInspection, path: string): Change {
  const bytes = project.files.get(path);
  return {
    path,
    expectedHash: bytes ? hash(bytes) : null,
    content: bytes?.toString() ?? null,
  };
}

export async function groupIntake(
  root: string,
  input: {
    revision: string;
    members: "all" | (string | number)[];
    by: string;
    capture?: string;
    request?: string;
    mode?: z.infer<typeof skillMode>;
  },
) {
  const request = input.request ?? randomUUID();
  const captured =
    input.capture === undefined
      ? undefined
      : await captureWork(root, {
          text: input.capture,
          by: input.by,
          submission: `capture:${request}`,
        });
  const project = await readSkillProject(root);
  const list = inspectWork(project);
  const savedGroup = list.items.find(
    ({ submission }) => submission === `group:${request}`,
  );
  if (savedGroup) return { id: savedGroup.id, group: savedGroup.group ?? [] };
  const asDisplayed = list.items.filter(({ id }) => id !== captured?.id);
  limitRevision(
    hash(JSON.stringify(asDisplayed.map(({ id, revision }) => [id, revision]))),
    input.revision,
  );
  const intake = asDisplayed.filter(
    ({ step, status }) => step === "intake" && status !== "withdrawn",
  );
  const chosen =
    input.members === "all"
      ? [...intake]
      : input.members.map((member) => {
          const item =
            typeof member === "number"
              ? intake[member - 1]
              : intake.find(({ id }) => id === member);
          if (!item) throw new Error(`Intake item not found: ${member}`);
          return item;
        });
  if (captured) {
    const saved = list.items.find(({ id }) => id === captured.id);
    if (saved?.step !== "intake")
      throw new Error("Captured item has moved; refresh Intake");
    chosen.push(saved);
  }
  const ids = new Set(chosen.map(({ id }) => id));
  if (ids.size !== chosen.length)
    throw new Error("Choose each intake item once");
  const changes = [
    ...skillLockGuards(),
    skillGuard(project, skillMetadataPath),
  ];
  const group = chosen.map(({ id, revision }) => {
    const item = skillWorkRecord(project, id);
    limitRevision(item.revision, revision);
    changes.push(skillGuard(project, item.record.file));
    return { id, revision };
  });
  if (!group.length) throw new Error("No Intake items selected");
  const id = createId("idea", ids);
  changes.push(
    freshWork(id, "Plan selected Intake", input.by, {
      step: "planning",
      intent: "plan",
      stopAt: "planning",
      status: "ready",
      group,
      submission: `group:${request}`,
      workflow: project.metadata?.skillWorkflow?.current ?? "standard",
      ...(input.mode ? { mode: skillMode.parse(input.mode) } : {}),
      activity: [skillEvent("captured", input.by, { to: "planning" })],
    }),
  );
  await applyOperation(root, { changes });
  return { id, group };
}

export async function beginSkillPlanning(
  root: string,
  id: string,
  revision: string,
  by: string,
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  limitRevision(item.revision, revision);
  if (item.state.step !== "intake") {
    const { state } = item;
    const definition = selectSkillDefinition(
      project.metadata?.skillWorkflow,
      state.workflow,
    );
    if (!state.decision || !canReopenStaleSkillPlan(state, definition))
      throw new Error(
        "Choose an Intake item or an unstarted item with stale plan approval",
      );
    state.approvalHistory = [...(state.approvalHistory ?? []), state.decision];
    delete state.decision;
    state.activity.push(
      skillEvent("moved", by, {
        from: state.step,
        to: "planning",
        text: "Plan changed after approval. Returned to Planning for a fresh decision.",
      }),
    );
    state.step = "planning";
    state.status = state.questions?.some(({ answers }) => !answers.length)
      ? "waiting"
      : "ready";
    return applyOperation(root, {
      changes: [
        ...skillLockGuards(),
        skillGuard(project, skillMetadataPath),
        ...skillGroupGuards(project, state),
        writeSkillWork(item.record, state),
      ],
    });
  }
  const state: State = {
    ...item.state,
    step: "planning",
    status: "ready",
    intent: "plan",
    stopAt: "planning",
  };
  state.activity.push(
    skillEvent("moved", by, { from: "intake", to: "planning" }),
  );
  await applyOperation(root, {
    changes: [...skillLockGuards(), writeSkillWork(item.record, state)],
  });
}

export async function saveSkillQuestions(
  root: string,
  id: string,
  revision: string,
  by: string,
  raw: unknown,
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  limitRevision(item.revision, revision);
  if (item.state.status !== "ready")
    throw new Error("Work must be ready before asking");
  const fields = skillQuestion.omit({ id: true, answers: true });
  const questions = z
    .array(fields)
    .min(1)
    .parse(raw)
    .map((question) => ({ ...question, id: randomUUID(), answers: [] }));
  item.state.questions = [...(item.state.questions ?? []), ...questions];
  item.state.status = "waiting";
  item.state.activity.push(
    skillEvent("result", by, { text: "Needs user input" }),
  );
  await applyOperation(root, {
    changes: [...skillLockGuards(), writeSkillWork(item.record, item.state)],
  });
  return questions;
}

export async function answerSkillQuestion(
  root: string,
  id: string,
  questionId: string,
  revision: string,
  by: string,
  raw: unknown,
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  limitRevision(item.revision, revision);
  const question = item.state.questions?.find(({ id }) => id === questionId);
  if (!question) throw new Error("Question not found");
  if (item.state.status === "completed")
    throw new Error("Completed decisions are historical");
  const answer = skillAnswer.omit({ by: true, at: true }).parse(raw);
  if (
    answer.selections.some(
      (selection) => !question.options.includes(selection),
    ) ||
    new Set(answer.selections).size !== answer.selections.length ||
    (question.selection === "one" && answer.selections.length > 1) ||
    (question.selection === "text" && answer.selections.length > 0)
  )
    throw new Error("Invalid question selection");
  if (
    !answer.selections.length &&
    !answer.text?.trim() &&
    !answer.future.length
  )
    throw new Error("An answer is required");
  const changes: Change[] = skillLockGuards();
  const previous = question.answers.at(-1)?.future ?? [];
  const seen = new Set<string>();
  const future = answer.future.map((request, index) => {
    const prior = previous[index];
    if (prior?.text === request.text && prior.id) {
      seen.add(prior.id);
      return { text: request.text, id: prior.id };
    }
    const futureId = createId("idea", seen);
    seen.add(futureId);
    changes.push(
      freshWork(futureId, text.parse(request.text), by, {
        step: "intake",
        intent: "capture",
        status: "idle",
        origin: { task: id, question: questionId },
        activity: [skillEvent("captured", by, { to: "intake" })],
      }),
    );
    return { text: request.text, id: futureId };
  });
  for (const prior of previous) {
    if (!prior.id || seen.has(prior.id)) continue;
    const child = skillWorkRecord(project, prior.id);
    child.state.activity.push(
      skillEvent("comment", by, {
        text: `Future request amended in ${id}; review this linked item.`,
      }),
    );
    if (child.state.step === "intake" && child.state.activity.length === 2) {
      child.state.status = "withdrawn";
    }
    changes.push(writeSkillWork(child.record, child.state));
  }
  question.answers.push({
    ...answer,
    future,
    by,
    at: new Date().toISOString(),
  });
  item.state.status = item.state.questions?.some(
    ({ answers }) => !answers.length,
  )
    ? "waiting"
    : "ready";
  if (item.state.step === "planning" || item.state.step === "idea") {
    delete item.state.plan;
    delete item.state.decision;
  }
  item.state.activity.push(skillEvent("answered", by, { text: questionId }));
  await applyOperation(root, {
    changes: [...changes, writeSkillWork(item.record, item.state)],
  });
  return { future, status: item.state.status };
}

export function skillGroupGuards(
  project: ProjectInspection,
  state: State,
): Change[] {
  return (state.group ?? []).map(({ id, revision }) => {
    const member = skillWorkRecord(project, id);
    limitRevision(member.revision, revision);
    return skillGuard(project, member.record.file);
  });
}

export async function saveSkillPlan(
  root: string,
  id: string,
  revision: string,
  by: string,
  raw: unknown,
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  limitRevision(item.revision, revision);
  if (item.state.step !== "planning" || item.state.status !== "ready")
    throw new Error("Work must be ready in Planning");
  const plan = skillPlan.parse(raw);
  const group = new Map(
    item.state.group?.map(({ id, revision }) => [id, revision]),
  );
  if (
    plan.members.length !== group.size ||
    new Set(plan.members.map(({ id }) => id)).size !== group.size ||
    plan.members.some(
      ({ id, dependsOn }) =>
        !group.has(id) ||
        dependsOn.some(
          (dependency) => dependency === id || !group.has(dependency),
        ),
    )
  )
    throw new Error("Plan must match the selected members and dependencies");
  const positions = new Map(plan.members.map(({ id }, index) => [id, index]));
  if (
    plan.members.some(({ id, dependsOn }) =>
      dependsOn.some(
        (dependency) =>
          (positions.get(dependency) ?? 0) >= (positions.get(id) ?? 0),
      ),
    )
  )
    throw new Error("List dependencies before dependent members");
  const guards = skillGroupGuards(project, item.state);
  item.state.plan = plan;
  item.state.status = "idle";
  item.state.activity.push(skillEvent("result", by, { text: "Plan ready" }));
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      ...guards,
      writeSkillWork(item.record, item.state),
    ],
  });
  return { id, plan };
}

export async function authorizeSkillPlan(
  root: string,
  id: string,
  revision: string,
  by: string,
  delegated?: string,
) {
  const project = await readSkillProject(root);
  const { record, state, revision: current } = skillWorkRecord(project, id);
  limitRevision(current, revision);
  if (
    state.step !== "planning" ||
    state.status !== "idle" ||
    !state.plan ||
    state.intent !== "workflow" ||
    state.stopAt
  )
    throw new Error("Only a full-workflow task with a saved plan may advance");
  const mode =
    state.mode ?? project.metadata?.skillWorkflow?.mode ?? "grilling";
  if (delegated !== undefined && mode !== "auto")
    throw new Error("An automatic plan decision requires Auto mode");
  state.decision = {
    mode,
    by: delegated === undefined ? text.parse(by) : "Coding agent",
    authority: delegated === undefined ? "user" : "delegated",
    revision: skillPlanRevision(state.plan),
    at: new Date().toISOString(),
    basis: delegated ? text.parse(delegated) : "Explicit user instruction",
  };
  const definition = selectSkillDefinition(
    project.metadata?.skillWorkflow,
    state.workflow,
  );
  const next = definition.steps.find(({ id }) => id === "planning")?.next;
  if (!next) throw new Error("Planning has no configured success transition");
  state.step = next;
  state.status = next === "completed" ? "completed" : "ready";
  state.activity.push(
    skillEvent("moved", state.decision.by, {
      from: "planning",
      to: next,
    }),
  );
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      ...skillGroupGuards(project, state),
      skillGuard(project, skillMetadataPath),
      writeSkillWork(record, state),
    ],
  });
  return { step: state.step, status: state.status };
}

export async function requestSkillExecution(
  root: string,
  id: string,
  revision: string,
  by: string,
  mode?: z.infer<typeof skillMode>,
) {
  const project = await readSkillProject(root);
  const { record, state, revision: current } = skillWorkRecord(project, id);
  limitRevision(current, revision);
  if (
    !["idle", "blocked"].includes(state.status) ||
    state.status === "withdrawn"
  )
    throw new Error("Work must be idle or blocked before requesting execution");
  const from = state.step;
  if (state.status === "blocked") state.retryStart = state.results?.length ?? 0;
  if (state.step === "intake") {
    const definition = selectSkillDefinition(
      project.metadata?.skillWorkflow,
      state.workflow,
    );
    const first = definition.steps.find(({ id }) => id === "intake")?.next;
    if (!first || first === "completed")
      throw new Error("No executable steps follow Intake");
    state.step = first;
  }
  state.intent = "workflow";
  delete state.stopAt;
  if (mode) state.mode = skillMode.parse(mode);
  state.status = state.step === "planning" && state.plan ? "idle" : "ready";
  state.activity.push(
    skillEvent("moved", by, {
      from,
      to: state.step,
      text: "Execution requested",
    }),
  );
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      skillGuard(project, skillMetadataPath),
      writeSkillWork(record, state),
    ],
  });
  return { step: state.step, status: state.status, intent: state.intent };
}

export async function recordSkillResolution(
  root: string,
  id: string,
  revision: string,
  by: string,
  input: unknown,
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  limitRevision(item.revision, revision);
  if (item.state.status !== "ready")
    throw new Error("Resolve context only for ready work");
  const resolution = z
    .strictObject({
      question: text,
      answer: text,
      kind: z.enum(["rule", "memory", "skill", "best-practice", "assumption"]),
      source: text,
    })
    .parse(input);
  const mode = item.state.mode ?? project.metadata?.skillWorkflow?.mode;
  if (resolution.kind === "assumption" && mode !== "auto")
    throw new Error("Grilling asks the user about unresolved decisions");
  item.state.resolutions = [
    ...(item.state.resolutions ?? []),
    { ...resolution, by: text.parse(by), at: new Date().toISOString() },
  ];
  item.state.activity.push(
    skillEvent("answered", by, { text: resolution.question }),
  );
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      skillGuard(project, skillMetadataPath),
      writeSkillWork(item.record, item.state),
    ],
  });
}

/** Resume the selected stage without changing the request's original scope. */
export async function resumeSkillWork(
  root: string,
  id: string,
  revision: string,
  by: string,
) {
  const project = await readSkillProject(root);
  const item = skillWorkRecord(project, id);
  limitRevision(item.revision, revision);
  if (item.state.status !== "blocked")
    throw new Error("Only blocked work needs explicit resume");
  const state = item.state;
  state.status = state.questions?.some(({ answers }) => !answers.length)
    ? "waiting"
    : "ready";
  state.retryStart = state.results?.length ?? 0;
  state.activity.push(
    skillEvent("moved", by, {
      from: state.step,
      to: state.step,
      text: "Resumed at the original step",
    }),
  );
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      skillGuard(project, skillMetadataPath),
      writeSkillWork(item.record, state),
    ],
  });
  return { step: state.step, status: state.status, intent: state.intent };
}
