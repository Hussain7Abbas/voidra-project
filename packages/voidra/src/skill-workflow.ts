import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createId } from "./ids.ts";
import { hash } from "./lifecycle.ts";
import {
  blockingPlanningDiagnostics,
  checkProject,
  FORMAT_VERSION,
  type ProjectInspection,
} from "./project.ts";
import { parseRecord, serializeRecord } from "./records.ts";
import { selectSkillDefinition } from "./skill-definition.ts";
import {
  SKILL_WORKFLOW_READER,
  skillMode,
  skillStageLockPath,
  skillStep,
  skillWorkSchema,
} from "./skill-workflow-schema.ts";
import { applyOperation } from "./writer.ts";

export const skillMetadataPath = ".voidra/voidra.json";
const locks = [
  ".voidra/local/run.lock",
  ".voidra/local/planning.lock",
  skillStageLockPath,
];
type Mode = z.infer<typeof skillMode>;
type State = z.infer<typeof skillWorkSchema>;
const nonblank = z
  .string()
  .min(1)
  .refine((value) => Boolean(value.trim()), "Must not be blank");
const captureSchema = z.strictObject({
  text: nonblank,
  by: nonblank,
  title: nonblank.optional(),
  intent: skillWorkSchema.shape.intent.optional(),
  submission: z.string().min(1).optional(),
  step: skillStep.optional(),
  mode: skillMode.optional(),
});

export function skillLockGuards() {
  return locks.map((path) => ({ path, expectedHash: null, content: null }));
}

export async function readSkillProject(
  root: string,
  adopted = true,
  options: { includePendingOperation?: boolean } = {},
): Promise<ProjectInspection> {
  const project = await checkProject(root);
  const issue = blockingPlanningDiagnostics(project).find(
    ({ code }) =>
      !options.includePendingOperation || code !== "incomplete-operation",
  );
  if (issue) throw new Error(issue.message);
  if (adopted && !project.metadata?.skillWorkflow)
    throw new Error("Initialize or adopt the skill workflow first");
  return project;
}

function metadataRevision(project: ProjectInspection): string {
  return hash(project.files.get(skillMetadataPath) ?? "");
}

export async function initializeSkillProject(
  root: string,
  name: string,
  mode: Mode = "grilling",
) {
  const project = await checkProject(root);
  if (
    project.files.size ||
    project.diagnostics.some((issue) => issue.code !== "required-file")
  ) {
    throw new Error("Existing planning data requires adoption");
  }
  return applyOperation(root, {
    changes: [
      {
        path: skillMetadataPath,
        expectedHash: null,
        content: `${JSON.stringify(
          {
            format: FORMAT_VERSION,
            requiredVoidra: SKILL_WORKFLOW_READER,
            project: {
              id: createId("prj"),
              name: nonblank.parse(name).trim(),
            },
            template: null,
            createdWith: `voidra/${SKILL_WORKFLOW_READER}`,
            skillWorkflow: { version: 1, mode: skillMode.parse(mode) },
          },
          null,
          2,
        )}\n`,
      },
      {
        path: ".voidra/README.md",
        expectedHash: null,
        content:
          "# Project planning\n\nRead project instructions and the saved task before work. Manage work with the installed Voidra skills. Capture new work in Intake unless the user requests Planning, QA, Security or execution. The project setting governs the mode. The request governs the scope. Use the matching installed checker after planning writes.\n",
      },
      { path: ".voidra/.gitignore", expectedHash: null, content: "local/\n" },
    ],
  });
}

export async function previewSkillWorkflow(root: string) {
  const project = await readSkillProject(root, false);
  const bindings = [...project.files]
    .filter(([path]) => !path.startsWith(".voidra/local/"))
    .map(([path, bytes]) => [path, hash(bytes)]);
  return {
    revision: hash(JSON.stringify(bindings)),
    adopted: Boolean(project.metadata?.skillWorkflow),
    paths: [skillMetadataPath],
  };
}

export async function adoptSkillWorkflow(
  root: string,
  revision: string,
  mode: Mode = "grilling",
) {
  const project = await readSkillProject(root, false);
  const bindings = [...project.files]
    .filter(([path]) => !path.startsWith(".voidra/local/"))
    .map(([path, bytes]) => [path, hash(bytes)]);
  if (revision !== hash(JSON.stringify(bindings)))
    throw new Error("Adoption preview changed");
  if (project.metadata?.skillWorkflow)
    throw new Error("Skill workflow is already enabled");
  const doc = project.records.get(skillMetadataPath)?.document;
  if (!doc) throw new Error("Project metadata is missing");
  return applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      ...bindings
        .filter(([path]) => path !== skillMetadataPath)
        .map(([path, expectedHash]) => ({
          path: String(path),
          expectedHash: String(expectedHash),
          content: project.files.get(String(path))?.toString() ?? null,
        })),
      {
        path: skillMetadataPath,
        expectedHash: metadataRevision(project),
        content: serializeRecord(doc, {
          ...doc.data,
          requiredVoidra: SKILL_WORKFLOW_READER,
          skillWorkflow: { version: 1, mode: skillMode.parse(mode) },
        }).toString(),
      },
    ],
  });
}

export async function setProjectMode(root: string, mode: Mode) {
  const project = await readSkillProject(root);
  const doc = project.records.get(skillMetadataPath)?.document;
  if (!doc) throw new Error("Project metadata is missing");
  return applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      {
        path: skillMetadataPath,
        expectedHash: metadataRevision(project),
        content: serializeRecord(doc, {
          ...doc.data,
          skillWorkflow: {
            ...project.metadata?.skillWorkflow,
            mode: skillMode.parse(mode),
          },
        }).toString(),
      },
    ],
  });
}

export async function captureWork(
  root: string,
  raw: z.input<typeof captureSchema>,
) {
  const input = captureSchema.parse(raw);
  const project = await readSkillProject(root);
  const existing = inspectWork(project).items.find(
    ({ submission }) => input.submission && submission === input.submission,
  );
  if (existing) {
    if (
      existing.text !== input.text &&
      existing.text.trimEnd() !== input.text.trimEnd()
    )
      throw new Error("This request ID was already used for different work");
    return existing;
  }
  const intent = input.intent ?? (input.step ? "step" : "capture");
  const definition = selectSkillDefinition(project.metadata?.skillWorkflow);
  const first = definition.steps.find(({ id }) => id === "intake")?.next;
  const requested =
    intent === "plan"
      ? "planning"
      : intent === "workflow"
        ? (input.step ?? first)
        : intent === "step"
          ? input.step
          : undefined;
  const known =
    requested &&
    definition.steps.some(({ id }) => id === requested) &&
    !["intake", "completed"].includes(requested);
  const step = known && requested ? requested : "intake";
  const id = createId("idea");
  const path = `.voidra/backlog/${id}.md`;
  const at = new Date().toISOString();
  const state: State = {
    step,
    workflow: project.metadata?.skillWorkflow?.current ?? "standard",
    intent,
    ...(input.submission ? { submission: input.submission } : {}),
    status: step === "intake" ? "idle" : "ready",
    ...(requested && !known ? { requestedStep: requested } : {}),
    ...(step !== "intake" && intent !== "workflow" ? { stopAt: step } : {}),
    ...(input.mode ? { mode: input.mode } : {}),
    activity: [
      { id: randomUUID(), kind: "captured", at, by: input.by, to: step },
    ],
  };
  const title =
    input.title ??
    input.text.trim().split(/\r?\n/)[0]?.slice(0, 120) ??
    "New work";
  await applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      {
        path: skillMetadataPath,
        expectedHash: metadataRevision(project),
        content: project.files.get(skillMetadataPath)?.toString() ?? null,
      },
      {
        path,
        expectedHash: null,
        content: serializeRecord(
          parseRecord(path, "---\n{}\n---\n"),
          {
            id,
            title,
            status: "new",
            createdBy: input.by,
            createdAt: at,
            skillWork: state,
          },
          input.text,
        ).toString(),
      },
    ],
  });
  return { id, title, ...state };
}

export function inspectWork(project: ProjectInspection) {
  const items = [...project.records].flatMap(([path, record]) => {
    if (record.kind !== "idea" || !record.document.data.skillWork) return [];
    const state = skillWorkSchema.parse(record.document.data.skillWork);
    return [
      {
        ...state,
        needsUserInput:
          state.questions?.some(({ answers }) => answers.length === 0) ?? false,
        id: String(record.document.data.id),
        title: String(record.document.data.title),
        text: record.document.body,
        revision: hash(project.files.get(path) ?? ""),
      },
    ];
  });
  return {
    mode: project.metadata?.skillWorkflow?.mode,
    intake: items
      .filter(({ step, status }) => step === "intake" && status !== "withdrawn")
      .map(({ id, title }, index) => ({ number: index + 1, id, title })),
    items,
    revision: hash(
      JSON.stringify(items.map(({ id, revision }) => [id, revision])),
    ),
  };
}

export async function listWork(root: string) {
  return inspectWork(await readSkillProject(root));
}

export async function commentOnWork(
  root: string,
  id: string,
  text: string,
  by: string,
) {
  const project = await readSkillProject(root);
  const record = [...project.records.values()].find(
    ({ kind, document }) => kind === "idea" && document.data.id === id,
  )?.document;
  if (!record) throw new Error("Work item not found");
  const state = skillWorkSchema.parse(record.data.skillWork);
  state.activity.push({
    id: randomUUID(),
    kind: "comment",
    at: new Date().toISOString(),
    by: nonblank.parse(by),
    text: nonblank.parse(text),
  });
  return applyOperation(root, {
    changes: [
      ...skillLockGuards(),
      {
        path: record.file,
        expectedHash: hash(record.raw),
        content: serializeRecord(record, {
          ...record.data,
          skillWork: state,
        }).toString(),
      },
    ],
  });
}
