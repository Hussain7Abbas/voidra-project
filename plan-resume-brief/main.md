# Voidra compact resume brief

Developed by isCoded. Planned 2026-12-18.

**Execution:** `done` on 2026-12-18. The user waived the remaining live Claude Code checks and authorized pushing to GitHub.

**Current phase:** None.

**Start instruction (2026-12-18):** “Start the resume brief plan and complete both phases, including the live Codex-to-Claude handoff where the plan changes and Claude waits for fresh approval before editing.”

## Goal

A developer can open a fresh Codex or Claude Code session, give it one Voidra task ID, and see the next permitted action without loading the full task history. If the approved plan changes between sessions, the brief identifies the stale decision and the runtime prevents implementation until the revised plan is approved.

## Scope

- Add an optional read-only `voidra task brief <id> [--project <dir>] [--json]` to the standalone skills-first CLI. Agents can resume directly from `.voidra/` or use `task show` for the full record and current revision. The user confirmed this choice on 2026-12-18.
- Give a stale, previously approved plan a same-task path back to Planning before implementation starts. Preserve the previous approval and bind any replacement approval to the current plan. Keep existing scope, questions, workflow revision, and mode intact.
- Verify a deliberate plan change in an installed, disposable Git fixture. Codex prepared the original plan in a live session. The installed runtime checked both revisions, and a deterministic copy exercised fresh approval and completion. The user waived the remaining live Claude Code steps on 2026-12-18.
- Desktop UI, legacy workflow changes, installer redesign, automatic task selection, persistent handoff files, test result caching, release and publishing are outside scope.

## Existing evidence and decisions

- `task show` currently selects an item from `listWork` and emits the full item. The Go workflow asks a resuming agent to read the original request, plan, comments, answers and results. Use the canonical task as the brief's source and fetch details on demand. [CLI](../packages/voidra/src/cli.ts) · [Installed workflow](../skills/voidra-go/references/skill-workflow.md)
- `beginSkillStage` already rejects a write stage with a missing or mismatched plan decision. `task plan` currently accepts Intake only, and `save-plan` requires ready Planning. There is no supported skills-first route from a stale, approved pre-implementation state back to Planning on that task. Previous live evidence tested a QA-only handoff and a changed requirement, and the new fixture will exercise an actual approval and a changed plan. [Stage guard](../tools/run-engine/src/skill-stage.ts) · [Planning](../packages/voidra/src/skill-planning.ts) · [SD-P07 evidence](../docs/verification/skill-driven-p07.md)
- Project Pilot's `brief` and focused feature view informed the split between a short next-action response and a full record. Voidra's existing revisions, workflow permissions and writer remain authoritative. [Project Pilot command reference](https://github.com/mohammedjaf96/project-pilot#context-efficient-commands)

## Architecture and compatibility

Compute the brief on demand from the selected task and its applicable workflow. Reuse the same plan digest and decision-matching logic as the runtime. Include the exact task revision needed by the existing commands. The brief is a read-only view whose output may become stale, so write commands still recheck the live revision and ownership. Keep private runner internals and unrelated task content out of the brief. An additive historical receipt must remain compatible with existing skill records, and existing readers must continue to reject a stale decision. Keep the shared format and generated installed copies aligned.

Planning assumes the local skills-first 1.3.0 work is the implementation baseline. Confirm its source and generated bundles agree before editing. The current checkout's existing `.voidra/` project uses the legacy contract and its personal queue is empty. This folder records the implementation checklist without adopting that project, queuing work, or recording an approval. No ADR is proposed for this reversible CLI addition.

## Phases

| Phase | Status | Depends on | Exit criteria | Evidence to record |
| --- | --- | --- | --- | --- |
| [RB-P01 Brief and stale-plan routing](01-resume-brief.md) | `done` | Explicit start | Bounded brief, correct next action, and safely reopened stale plan through installed CLI behavior | [Focused checks](01-resume-brief.md#execution-evidence) |
| [RB-P02 Final verification](02-final-verification.md) | `done` | RB-P01 | Full standalone regression, installed stale-approval refusal and explicit fresh approval, measured payload | [Verification evidence and waived live steps](../docs/verification/resume-brief.md) |

```mermaid
flowchart LR
  A[Codex saves plan A] --> B[Fixture owner approves A]
  B --> C[Codex exits]
  C --> D[Fixture changes plan A to B]
  D --> E[Fresh Claude session reads the brief]
  E --> F[Runtime rejects stale approval]
  F --> G[Reopen and explicitly approve B]
  G --> H[Implement and verify B]
```
