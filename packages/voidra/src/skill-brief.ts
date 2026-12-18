import { lstat } from "node:fs/promises";
import { join } from "node:path";
import { selectSkillDefinition } from "./skill-definition.ts";
import {
  canReopenStaleSkillPlan,
  skillGroupGuards,
  skillPlanBinding,
  skillWorkRecord,
} from "./skill-planning.ts";
import { readSkillProject, skillLockGuards } from "./skill-workflow.ts";

function display(value: string, limit: number): string {
  let result = "";
  let bytes = 0;
  for (const character of value) {
    const safe = /\p{Cc}/u.test(character) ? " " : character.toWellFormed();
    bytes += Buffer.byteLength(safe);
    if (bytes > limit - 3) return `${result}…`;
    result += safe;
  }
  return result;
}

async function coordinationPending(root: string): Promise<boolean> {
  const paths = [
    ...skillLockGuards().map(({ path }) => path),
    ".voidra/local/writer.lock",
  ];
  const present = await Promise.all(
    paths.map(async (path) => {
      try {
        await lstat(join(root, path));
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        return false;
      }
    }),
  );
  return present.some(Boolean);
}

function nextAction(input: {
  state: ReturnType<typeof skillWorkRecord>["state"];
  definition: ReturnType<typeof selectSkillDefinition>;
  mode: "auto" | "grilling";
  busy: boolean;
  questions: number;
  groupChanged: boolean;
  approval: "none" | "required" | "current" | "stale";
}): { action: string; reason: string } {
  const { state, definition, mode, busy, questions, groupChanged, approval } =
    input;
  if (busy)
    return {
      action: "recover-or-wait",
      reason:
        "Wait for the current owner or use the explicit recovery procedure before continuing.",
    };
  if (state.status === "completed" || state.status === "withdrawn")
    return { action: "stop", reason: "This work item is closed." };
  if (questions || state.status === "waiting")
    return {
      action: "await-user-input",
      reason: "Resolve the outstanding questions before continuing.",
    };
  if (groupChanged)
    return {
      action: "review-group",
      reason:
        "A selected member changed. Review the grouped scope before continuing.",
    };
  if (approval === "stale") {
    if (canReopenStaleSkillPlan(state, definition))
      return {
        action: "reopen-planning",
        reason:
          "The plan changed after approval. Stop before editing. Reopen Planning to obtain fresh approval.",
      };
    return {
      action: "review-stale-approval",
      reason:
        "The prior approval is stale. Review the task and its current plan before any implementation.",
    };
  }
  if (state.status === "blocked")
    return {
      action: "resume-blocked",
      reason: "Inspect the blocker before explicitly resuming the same stage.",
    };
  if (state.step === "intake" || state.intent === "capture")
    return {
      action: "await-direction",
      reason:
        "The request is captured. Wait for explicit planning or execution intent.",
    };
  if (state.step === "planning") {
    if (state.status === "ready")
      return {
        action: "prepare-plan",
        reason:
          "Review the scoped requirements and save the plan for this item.",
      };
    if (state.intent === "workflow" && !state.stopAt && state.plan)
      return mode === "auto"
        ? {
            action: "authorize-delegated-plan",
            reason:
              "Review the plan and record an exact delegated decision within the authorized scope.",
          }
        : {
            action: "approve-plan",
            reason:
              "Show the exact saved plan and wait for explicit approval before editing.",
          };
    return {
      action: "stop",
      reason: "Planning is parked at the requested boundary.",
    };
  }
  const step = definition.steps.find(({ id }) => id === state.step);
  if (
    state.status !== "ready" ||
    !step ||
    !["read", "write"].includes(step.kind)
  )
    return {
      action: "stop",
      reason: "Inspect the task before advancing its workflow.",
    };
  if (
    step.kind === "write" &&
    definition.steps.some(({ id }) => id === "planning") &&
    approval !== "current"
  )
    return {
      action: "review-stale-approval",
      reason:
        "Implementation requires a current plan decision. Review the saved task before editing.",
    };
  return {
    action: "start-stage",
    reason: "Read the task details and use the guarded runtime for this stage.",
  };
}

export async function getSkillBrief(root: string, id: string) {
  const project = await readSkillProject(root, true, {
    includePendingOperation: true,
  });
  const { record, state, revision } = skillWorkRecord(project, id);
  const settings = project.metadata?.skillWorkflow;
  const definition = selectSkillDefinition(settings, state.workflow);
  const mode = state.mode ?? settings?.mode ?? "grilling";
  const binding = skillPlanBinding(state);
  const approval = state.decision
    ? binding.current
      ? "current"
      : "stale"
    : state.plan && state.intent === "workflow" && !state.stopAt
      ? "required"
      : "none";
  const open = (state.questions ?? []).filter(
    ({ answers }) => answers.length === 0,
  );
  const busy =
    project.diagnostics.some(({ code }) => code === "incomplete-operation") ||
    (await coordinationPending(root));
  let groupChanged = false;
  if (!busy && state.group?.length) {
    try {
      skillGroupGuards(project, state);
    } catch {
      groupChanged = true;
    }
  }
  return {
    id,
    title: display(String(record.data.title), 160),
    revision,
    step: display(state.step, 80),
    status: state.status,
    mode,
    intent: state.intent,
    ...(state.stopAt ? { stopAt: display(state.stopAt, 80) } : {}),
    approval: {
      state: approval,
      planRevision: binding.planRevision,
      approvedRevision: /^[a-f0-9]{64}$/.test(binding.approvedRevision ?? "")
        ? binding.approvedRevision
        : undefined,
    },
    questions: { open: open.length, ids: open.slice(0, 3).map(({ id }) => id) },
    ...(state.group?.length
      ? {
          group: {
            count: state.group.length,
            ids: state.group
              .filter(({ id }) => /^idea-[0-9a-hjkmnp-tv-z]{6}$/.test(id))
              .slice(0, 3)
              .map(({ id }) => id),
          },
        }
      : {}),
    next: nextAction({
      state,
      definition,
      mode,
      busy,
      questions: open.length,
      groupChanged,
      approval,
    }),
    details: `task show ${id}`,
  };
}

export function formatSkillBrief(
  brief: Awaited<ReturnType<typeof getSkillBrief>>,
): string {
  return [
    `${brief.id} · ${brief.title}`,
    `Revision: ${brief.revision}`,
    `Stage: ${brief.step} (${brief.status}) · ${brief.mode} · ${brief.intent}${brief.stopAt ? ` through ${brief.stopAt}` : ""}`,
    `Approval: ${brief.approval.state}`,
    ...(brief.approval.planRevision
      ? [`Plan: ${brief.approval.planRevision}`]
      : []),
    ...(brief.approval.approvedRevision
      ? [`Approved: ${brief.approval.approvedRevision}`]
      : []),
    ...(brief.questions.open
      ? [
          `Open questions: ${brief.questions.open} (${brief.questions.ids.join(", ")})`,
        ]
      : []),
    ...(brief.group
      ? [`Group: ${brief.group.count} (${brief.group.ids.join(", ")})`]
      : []),
    `Next (${brief.next.action}): ${brief.next.reason}`,
    `Details: ${brief.details}`,
  ].join("\n");
}
