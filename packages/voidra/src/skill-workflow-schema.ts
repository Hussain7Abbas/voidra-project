import { z } from "zod";

export const SKILL_WORKFLOW_READER = "1.3.0";
export const skillMode = z.enum(["auto", "grilling"]);
export const skillStep = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
export const defaultSkillSteps = [
  "intake",
  "idea",
  "planning",
  "implementation",
  "qa",
  "security",
  "completed",
] as const;

export const skillDefinition = z.looseObject({
  name: z.string().min(1),
  steps: z
    .array(
      z.looseObject({
        id: skillStep,
        label: z.string().min(1),
        purpose: z.string().min(1),
        kind: z.enum(["capture", "read", "write", "complete"]),
        next: skillStep.optional(),
        rework: z.array(skillStep).default([]),
        skills: z.array(skillStep).default([]),
      }),
    )
    .min(2),
});

export const skillStageLockPath = ".voidra/local/skill-stage.json";

export const skillWorkflowSettings = z.looseObject({
  version: z.literal(1),
  mode: skillMode,
  current: z.string().optional(),
  definitions: z.record(z.string(), skillDefinition).optional(),
});

export const skillAnswer = z.looseObject({
  selections: z.array(z.string()),
  raw: z.string().optional(),
  text: z.string().optional(),
  future: z.array(
    z.looseObject({ text: z.string().min(1), id: z.string().optional() }),
  ),
  reuseGlobally: z.boolean().default(false),
  by: z.string().min(1),
  at: z.iso.datetime(),
});

export const skillQuestion = z.looseObject({
  id: z.uuid(),
  text: z.string().min(1),
  why: z.string().min(1),
  options: z.array(z.string()).default([]),
  selection: z.enum(["one", "many", "text"]),
  answers: z.array(skillAnswer).default([]),
});

export const skillPlan = z.looseObject({
  requirements: z.string().min(1),
  approach: z.string().min(1),
  acceptance: z.array(z.string().min(1)).min(1),
  members: z
    .array(
      z.looseObject({
        id: z.string(),
        acceptance: z.array(z.string().min(1)).min(1),
        dependsOn: z.array(z.string()).default([]),
      }),
    )
    .default([]),
});

const skillPlanDecision = z.looseObject({
  mode: skillMode,
  by: z.string().min(1),
  revision: z.string(),
  at: z.iso.datetime(),
  basis: z.string().min(1),
  authority: z.enum(["user", "delegated"]),
});

export const skillWorkSchema = z.looseObject({
  step: skillStep,
  workflow: z.string().optional(),
  submission: z.string().optional(),
  retryStart: z.number().int().nonnegative().optional(),
  decision: skillPlanDecision.optional(),
  approvalHistory: z.array(skillPlanDecision).optional(),
  results: z
    .array(
      z.looseObject({
        step: skillStep,
        at: z.iso.datetime(),
        by: z.string().min(1),
        revision: z.string(),
        source: z.string(),
        outputs: z.record(z.string(), z.string().nullable()).optional(),
        commits: z
          .array(z.looseObject({ path: z.string(), commit: z.string() }))
          .optional(),
        outcome: z.enum(["pass", "findings", "blocked"]),
        summary: z.string().min(1),
        checks: z.array(
          z.looseObject({
            name: z.string().min(1),
            passed: z.boolean(),
            evidence: z.string().min(1),
          }),
        ),
        skills: z.array(
          z.looseObject({
            name: z.string().min(1),
            scope: z.enum(["project", "user"]),
            revision: z.string(),
          }),
        ),
      }),
    )
    .optional(),
  intent: z.enum(["capture", "plan", "step", "workflow"]),
  stopAt: skillStep.optional(),
  mode: skillMode.optional(),
  requestedStep: skillStep.optional(),
  status: z.enum([
    "idle",
    "ready",
    "waiting",
    "blocked",
    "completed",
    "withdrawn",
  ]),
  questions: z.array(skillQuestion).optional(),
  resolutions: z
    .array(
      z.looseObject({
        question: z.string().min(1),
        answer: z.string().min(1),
        kind: z.enum([
          "rule",
          "memory",
          "skill",
          "best-practice",
          "assumption",
        ]),
        source: z.string().min(1),
        by: z.string().min(1),
        at: z.iso.datetime(),
      }),
    )
    .optional(),
  plan: skillPlan.optional(),
  idea: z.string().min(1).optional(),
  group: z
    .array(z.looseObject({ id: z.string(), revision: z.string() }))
    .optional(),
  origin: z.looseObject({ task: z.string(), question: z.uuid() }).optional(),
  activity: z
    .array(
      z.looseObject({
        id: z.uuid(),
        kind: z.enum([
          "captured",
          "comment",
          "moved",
          "result",
          "answered",
          "blocked",
        ]),
        at: z.iso.datetime(),
        by: z.string().min(1),
        text: z.string().optional(),
        from: skillStep.optional(),
        to: skillStep.optional(),
      }),
    )
    .min(1),
});
