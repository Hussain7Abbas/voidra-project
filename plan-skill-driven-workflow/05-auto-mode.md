# SD-P05 — Run the default workflow in Auto mode

[Tracker](main.md) · Needs: SD-P04 · Status: `in-progress`

## Objective and context

A user requests workflow execution in Auto (explicitly or using the project default)
and an eligible task advances through its authorized scope without routine attention.
P03 supplies scoped resolutions; P04 supplies guarded stage execution. Existing
legacy human-approval APIs cannot safely represent delegated automatic decisions.

## Requirements and exclusions

Cover D06 with the same D07 context lookup and D05 unrestricted installed skills.
Auto is a decision/execution policy, not a claim to have permissions or credentials
the agent lacks. Do not weaken host instructions, planning-only mode, source guards,
release-specific approval, private-file exclusions or immutable publication rules.

## Owned components and proposed changes

- Existing: `packages/voidra/src/{schemas,lifecycle,gates,approval,queue,task-workflow}.ts`;
  `tools/run-engine/src/{run,runtime,architecture}.ts` and Go/Plan procedures.
- Proposed: effective-policy resolution, exact delegated-decision receipts and
  assumption/result schemas, plus bounded no-progress detection.

## Stories and concrete tasks

1. **SD-P05-01: Select and bind mode (3 points; needs P04).** Expose explicit user
   configuration through skills/helper/CLI: user default, project override and task
   override, retaining source/actor/time. Proposed fresh default is Grilling.
   Capture the effective policy when a run consumes a task. A mode change cannot
   silently alter an in-progress run; apply it at a guarded boundary, invalidating
   dependent decisions when required. Existing projects do not opt into Auto by
   upgrading tools.
   Bind request/task/group overrides as explicit overrides of the project setting,
   without persisting a changed project default. Selecting a mode is independent
   of authorizing capture, planning, a particular step or full execution.
2. **SD-P05-02: Resolve decisions and continue (5 points; needs 01).** Auto first
   uses applicable instructions, answers, scoped memory, skill guidance and best
   practices. For remaining product/technical unknowns, select and explain a
   reasonable assumption within the delegated task scope. Publish exact decision
   receipts and continue routine plan/review transitions without human prompts.
   Do not label assumptions user-confirmed or set global reuse. Changed plan/input
   hashes invalidate the receipt and require new evaluation under existing Auto
   authority; do not forge human approval. Record automatic product-direction
   conflict resolutions and their impact. Future items remain Intake unless
   separately selected for work; Auto does not expand the task by capturing them.
   Unqualified new work remains Intake even in Auto. Explicit plan-only and grouped
   planning stop at the plan; direct QA/Security stops at the requested examination.
   A saved Auto default is never permission to broaden those requests into fixes
   or full implementation.
3. **SD-P05-03: Rework automatically, stop honestly and resume (5 points; needs 02).**
   Ordinary QA/Security rejection routes to the appropriate earlier step, followed
   by correction and affected checks without user intervention. Preserve the failed
   result as evidence, not as an automatic Blocked state. Use precise Blocked
   outcomes with resume step only when execution cannot proceed: unavailable/
   unauthorized capabilities, human-only dependencies or exhausted no-progress
   recovery. Try relevant skills/allowed recovery within scope without fabricating
   access or passing checks. Detect repeated unchanged failure fingerprints with
   recorded bounded retry policy. A later supplied answer/access change resumes
   only required work. `voidra-plan` can resolve/plan automatically but cannot
   implement, perform quality completion, commit or release. Auto does not grant
   publication authority.

## Observable acceptance criteria

- One explicit Auto request completes a normal default-workflow task without a
  routine question, human plan approval or manual completion checkpoint.
- A QA/Security rejection is corrected and rechecked to completion in the same
  unattended workflow; Blocked appears only when recovery cannot proceed.
- Answer sources and assumptions are inspectable; legacy human decisions remain
  byte-identical. All normal source/ownership/evidence checks still apply.
- Auto with missing facts makes labeled task-local decisions; missing actual access
  yields a truthful blocker. Conflicting higher-priority instructions are obeyed.
- Changed plan, memory, comments or source cannot reuse stale authority/evidence.
- Auto planning-only cannot implement even if a skill suggests it; switching modes
  preserves history and does not replay already consumed work.
- With project default Auto, vague new work only captures, selected/group planning
  writes only the plan, and direct Security only examines. Per-request overrides
  apply without rewriting project settings or losing group/member scope.
- A failed repair loop stops with reproducible evidence and resumes after correction.

## Phase-only verification

Add proposed `execution-policy.test.ts` and `auto-mode.test.ts` under the owning
package/runtime tests. Extend existing `approval`, `guards`, `recovery`, `task-quality`
and `lifecycles` seams. Include re-evaluation after input changes, identical failures,
explicit human-only steps, unavailable credentials and global-opt-in preservation.
Test the saved Auto setting independently from capture/plan-only/direct-step/full-
execution intent, including grouped tasks with an explicit request mode override.
Run focused tests, relevant type/lint and changed generator checks.

Both actual clients must run one unattended end-to-end fixture including failed
review and automatic correction, one truthful blocker, one context conflict and
one planning-only refusal. Record command/model/effort,
permissions and actual questions/commits/results. Check that the test harness did
not secretly supply approvals or broaden permissions to manufacture success.

## Failure, recovery and rollback

Mode/decision receipts are expected-hash guarded and recoverable. Switching future
work to Grilling disables further automatic decisions while retaining historical
Auto assumptions and completed work. Recovery reuses the consumed exact policy
until a legitimate guarded change; no forged approval or cleared lock.

## Documentation and hand-off

Document mode selection, authority, assumption provenance, blockers and planning-only
behavior in public agent/user guides and generated references; update affected
profile/instruction descriptions through their authorized boundaries. Record actual
evidence in `docs/verification/skill-driven-p05.md`. Hand off both-mode fixtures to P06.

## Execution log

`in-progress` on 2026-11-20. The mode and exact plan decision govern scope. Focused tests cover Auto rework and completion. The Claude default-model retry and the integrated authorization matrix remain open.
