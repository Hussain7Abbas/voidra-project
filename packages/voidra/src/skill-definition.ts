import type { z } from "zod";
import { hash } from "./lifecycle.ts";
import { serializeRecord } from "./records.ts";
import {
  readSkillProject,
  skillLockGuards,
  skillMetadataPath,
} from "./skill-workflow.ts";
import { skillDefinition } from "./skill-workflow-schema.ts";
import { applyOperation } from "./writer.ts";

type Definition = z.infer<typeof skillDefinition>;
const standard = skillDefinition.parse({
  name: "Standard",
  steps: [
    {
      id: "intake",
      label: "Intake",
      purpose: "Capture the original work request.",
      kind: "capture",
      next: "idea",
    },
    {
      id: "idea",
      label: "Idea",
      purpose: "Evaluate product fit and business rules.",
      kind: "read",
      next: "planning",
    },
    {
      id: "planning",
      label: "Planning",
      purpose: "Write requirements, approach and acceptance criteria.",
      kind: "read",
      next: "implementation",
    },
    {
      id: "implementation",
      label: "Implementation",
      purpose: "Implement and check the planned change.",
      kind: "write",
      next: "qa",
      rework: ["planning", "idea"],
    },
    {
      id: "qa",
      label: "QA",
      purpose: "Verify behavior and edge cases against the original intent.",
      kind: "read",
      next: "security",
      rework: ["implementation", "planning", "idea"],
    },
    {
      id: "security",
      label: "Security",
      purpose: "Perform defensive source and configuration review.",
      kind: "read",
      next: "completed",
      rework: ["implementation", "planning", "idea"],
    },
    {
      id: "completed",
      label: "Completed",
      purpose: "Retain the task and verification evidence.",
      kind: "complete",
    },
  ],
});

export function checkSkillDefinition(input: unknown): Definition {
  const definition = skillDefinition.parse(input);
  const stages = new Map(definition.steps.map((step) => [step.id, step]));
  if (stages.size !== definition.steps.length)
    throw new Error("Workflow step IDs must be unique");
  if (
    stages.get("intake")?.kind !== "capture" ||
    stages.get("completed")?.kind !== "complete"
  )
    throw new Error("A workflow needs Intake and Completed boundaries");
  for (const step of definition.steps) {
    if (
      (step.id !== "intake" && step.kind === "capture") ||
      (step.id !== "completed" && step.kind === "complete") ||
      (step.id === "completed" && (step.next || step.rework.length))
    )
      throw new Error(
        "Only Intake and Completed may define workflow boundaries",
      );
    const visited = new Set([step.id]);
    let current = step;
    while (current.kind !== "complete") {
      const next = current.next && stages.get(current.next);
      if (!next || visited.has(next.id))
        throw new Error(`Invalid transition from ${current.id}`);
      visited.add(next.id);
      current = next;
    }
    if (
      step.rework.some(
        (id) => !stages.has(id) || id === step.id || id === "completed",
      )
    )
      throw new Error(`Invalid rework transition for ${step.id}`);
  }
  return definition;
}

export function selectSkillDefinition(
  settings?: {
    current?: string | undefined;
    definitions?: Record<string, Definition> | undefined;
  },
  revision?: string,
) {
  const key = revision ?? settings?.current ?? "standard";
  if (key === "standard") return standard;
  const definition = settings?.definitions?.[key];
  if (!definition || hash(JSON.stringify(definition)) !== key)
    throw new Error("Workflow revision is missing or changed");
  return checkSkillDefinition(definition);
}

export async function saveSkillDefinition(
  root: string,
  revision: string,
  input: unknown,
) {
  const project = await readSkillProject(root);
  const doc = project.records.get(skillMetadataPath)?.document;
  if (!doc || hash(doc.raw) !== revision)
    throw new Error("Project settings changed");
  const definition = checkSkillDefinition(input);
  const id = hash(JSON.stringify(definition));
  const settings = project.metadata?.skillWorkflow;
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      {
        path: skillMetadataPath,
        expectedHash: revision,
        content: serializeRecord(doc, {
          ...doc.data,
          skillWorkflow: {
            ...settings,
            current: id,
            definitions: { ...settings?.definitions, [id]: definition },
          },
        }).toString(),
      },
    ],
  });
  return { id, definition };
}

export async function adoptDefinitionForWork(
  root: string,
  id: string,
  revision: string,
  target: string,
  step: string,
  by: string,
) {
  const project = await readSkillProject(root);
  const { skillWorkRecord, skillEvent, skillGuard, writeSkillWork } =
    await import("./skill-planning.ts");
  const item = skillWorkRecord(project, id);
  if (item.revision !== revision)
    throw new Error("Work changed; refresh adoption");
  if (item.state.status === "completed" || item.state.status === "withdrawn")
    throw new Error("Preserve historical work");
  const definition = selectSkillDefinition(
    project.metadata?.skillWorkflow,
    target,
  );
  const mapped = definition.steps.find(({ id }) => id === step);
  if (!mapped || mapped.kind === "complete" || mapped.kind === "write")
    throw new Error("Map work to Intake, Planning, or an examination step");
  const from = item.state.step;
  item.state.workflow = target;
  item.state.step = step;
  item.state.status = item.state.questions?.some(
    ({ answers }) => !answers.length,
  )
    ? "waiting"
    : step === "intake"
      ? "idle"
      : "ready";
  if (item.state.stopAt) item.state.stopAt = step;
  delete item.state.decision;
  delete item.state.plan;
  item.state.activity.push(
    skillEvent("moved", by, {
      from,
      to: step,
      text: `Adopted workflow ${target}`,
    }),
  );
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      skillGuard(project, skillMetadataPath),
      writeSkillWork(item.record, item.state),
    ],
  });
}
