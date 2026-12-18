# SD-P06 — Edit workflow steps, transitions and skill defaults

[Tracker](main.md) · Needs: SD-P05 · Status: `in-progress`

## Objective and context

Users can adapt their workflow using skills and file/CLI operations, while running
tasks remain tied to the workflow they consumed. P01 established revisioned default
definitions; P04/P05 execute their step contracts. Current legacy enum overrides
remain supported separately and are not silently reinterpreted.

## Requirements and exclusions

Cover D04–D05 and D19 with both modes. Support adding/removing/reordering/renaming steps,
purpose and input/output requirements, transitions and preferred skills. No GUI
editor, executable workflow plugins, remote skill downloads or general parallel
agent scheduler. Editable definitions are data interpreted by the runtime.

## Owned components and proposed changes

- Existing/new public workflow schemas, validation, migration, queue and CLI helpers
  under `packages/voidra/src/`; existing legacy lifecycle helpers stay authoritative
  for legacy projects.
- Existing stage dispatch and policy code in `tools/run-engine/src/`, templates
  and authored Go/Plan/architecture procedures.
- Proposed workflow inspect/edit/validate/adopt commands; exact spelling finalized
  with help tests, not represented as existing commands by this plan.

## Stories and concrete tasks

1. **SD-P06-01: Edit a valid definition (5 points; needs P05).** Allow stable step
   IDs with editable labels, purposes, declared input/output artifacts, execution
   capability and success/rework transitions. Validate missing targets, orphaned
   steps, unreachable completion and malformed schemas. Intentional backward
   transitions are valid; unconditional no-progress loops are not. Do not force
   custom stages back into the old enum or silently add omitted stages. Source-
   read-only versus write-capable behavior is explicit. Blocked and needs-user-input
   remain orthogonal to user-defined step names.
   Define valid direct-entry behavior for requested custom stages against their
   actual inputs/capabilities; earlier stage names alone are not prerequisites.
   Preserve unknown/ambiguous target requests in Intake, with a resolution path
   rather than rejecting capture. Mode does not override the explicit stop point.
2. **SD-P06-02: Configure skills and proportional work (3 points; needs 01).** Let
   users assign preferred skills per step and override project defaults per task,
   while preserving freedom to use additional installed skills. A declared skip
   or non-applicability route has an explicit reason/result, not invented QA/security
   proof. The default retains separate Idea, Planning, QA and Security; a deliberately
   customized workflow is displayed accurately with its own completion conditions.
   Record what checks were skipped instead of labeling such work fully checked.
3. **SD-P06-03: Adopt without rewriting active work (5 points; needs 01–02).** Store
   immutable definition revisions; new tasks inherit a selected revision. Existing
   tasks keep theirs unless an explicit migration preview maps the old/current step,
   questions, plan and required checks. Refuse active-owner migration or stale
   previews. Removing a step cannot erase its history or orphan a blocked resume
   target. Changes to defaults/memory do not mutate a consumed workflow. Represent
   migrations and mode overrides in activity with actor/time and affected evidence.

## Observable acceptance criteria

- A simple short workflow and a workflow with an extra design/research step both
  run through installed skills without GUI or hardcoded stage-name dispatch.
- The original default workflow still produces distinct QA/Security evidence.
- An edited definition affects new tasks; an interrupted existing task resumes
  against its original revision until explicitly migrated.
- Missing destinations, malformed capabilities, stale migration and owner conflicts
  refuse without partial writes. Valid rework loops retain their findings/history.
- Preferred skills do not become an allowlist. A missing default can be replaced by
  another suitable installed skill, with the choice recorded.
- Completed history and legacy lifecycle overrides remain unchanged.
- Explicit requests can target a custom step without a compulsory walk through
  earlier steps; missing actual inputs are surfaced after successful capture.

## Phase-only verification

Extend public `project-lifecycles`, `migration`, `queue`, `schemas` and CLI tests;
add proposed `workflow-definitions.test.ts` and `workflow-adoption.test.ts`.
Runtime fixtures cover custom write/read-only steps, explicit skip routes, orphaned
state, renamed labels, failed rework and revision changes mid-run. Verify ignored
unknown fields survive and compatibility fields cannot authorize the wrong engine.

Run only affected package/runtime tests and changed type/lint/generator checks.
Both actual clients should execute an edited short workflow and one extra-step
workflow using installed copies, demonstrating P05 policy behavior on custom stages.

## Failure, recovery and rollback

Rollback selects a previous workflow revision for future tasks; it does not rewrite
already consumed work. Failed task migration restores its exact prior state through
the project writer or leaves a recoverable receipt. Preserve old definition revisions
as long as any task/history references them. Never downgrade an unsupported reader.

## Documentation and hand-off

Document the workflow definition/transition/capability contract, examples and adoption
procedure; update format/CLI/API, compatibility, template and skill references.
Record actual evidence in `docs/verification/skill-driven-p06.md`. M3 requires both
modes and custom workflows with installed skills; GUI remains future scope.

## Execution log

`in-progress` on 2026-11-20. Definition validation, revision pinning and explicit task adoption are implemented. Focused tests cover version pinning and stale settings. Both real clients completed a custom Design stage and a short write-capable workflow. See [current evidence](../docs/verification/skill-driven-p06.md).
