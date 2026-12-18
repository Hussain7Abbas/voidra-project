# SD-P02 — Examine ideas, answer combined questions and plan

[Tracker](main.md) · Needs: SD-P01 · Status: `done`

## Objective and context

Move one captured request through Idea and Planning using installed skills alone.
Preserve the original request, evaluate business logic/product alignment and produce
requirements, blueprint and acceptance criteria. Current question answers allow
choice OR text, and current workflow planning insists on a nonempty frontier;
neither supports the accepted new behavior directly.

## Requirements and exclusions

Cover D02–D03, D07–D08, D10–D14, D18 and Planning entry under D19. Implement Grilling's answer-first behavior using
explicit project/task context and applicable installed guidance; P03 adds reusable
user memory. No Auto implementation, global-store writes or source implementation.
Intake remains capture-only until the user requests progression.

## Owned components and proposed changes

- Existing: `packages/voidra/src/{schemas,gates,planning,project,task-workflow,lifecycle,knowledge,cli}.ts`
  and owning tests; additive extensions only for opted-in records.
- Existing: `tools/run-engine/src/{architecture,architecture-cli,run,runtime}.ts`,
  `skills/voidra-{go,plan,architect-general}/` authored procedures and templates.
- Proposed: structured combined-answer/follow-up helpers, per-task comment/activity
  records, and Idea procedure references. Generated copies remain generator-owned.

## Stories and concrete tasks

1. **SD-P02-01: Examine an intake item (3 points; needs P01).** Reuse the captured
   identity/provenance; record intended user outcome, business rules, alignment,
   rejected/duplicate evidence and open uncertainties. A business conflict is
   explained with source links; never silently change the project direction.
   A rejected/deferred idea retains its reason. Idea writes planning only.
2. **SD-P02-02: Answer without losing scope (5 points; needs 01).** Extend questions
   with declared single/multiple/free-text behavior, selections plus custom text,
   raw response, actor/time, resolution provenance and `reuseGlobally: false` by
   default (field spelling proposed). Validate nonexistent/duplicate/incompatible
   selections and raw Markdown preservation. Retain legacy answer forms unchanged.
   Separate current qualifications from structured future-intake requests; one
   guarded project operation saves the answer, linked future items and activity.
   Repeated application uses stable origin IDs and does not duplicate items.
   Define amended/withdrawn responses explicitly: the proposed default can update
   or withdraw only an untouched, unconsumed origin-owned Intake item under exact
   revision guards. Retain its earlier content in history. Independently edited or
   progressed future work is preserved; append a linked amendment/reconciliation
   notice instead of silently overwriting or cancelling it. Preserve every answer
   revision and stable source links; repeat recovery cannot recreate withdrawn work.
3. **SD-P02-03: Ask only needed questions, then plan (5 points; needs 01–02).** Read
   instructions, product context, prior answers, comments and applicable skills
   before deciding a question is open. A sufficient context can yield zero new
   questions; remove compulsory synthetic frontiers only for the new contract.
   Ask independent unresolved questions together and preserve prerequisites.
   Questions may arise at any step; set needs-user-input with explicit question
   references without moving/forgetting the workflow position. A true dependency/
   capability blocker retains a reason and resume step separately. Completing the
   needed answers clears that flag and resumes the appropriate request exactly once.
   Publish exact plan files and human/delegated decision boundaries; this phase's
   Grilling plan decisions retain actual user authority where configured.
4. **SD-P02-04: Plan selected Intake as a group (8 points; needs 01–03).** Support
   a single item, selected stable IDs/displayed references, or the entire current
   Intake. For “add this and plan all Intake”, durably capture first and preserve
   the intended membership snapshot including the new item in the request receipt.
   A later group-selection/planning failure must not discard that captured input.
   Resolve “1, 5, 8” against
   the displayed list revision, never whichever items later occupy those positions.
   Store one planning artifact referencing existing members, with shared objectives,
   architecture, dependencies/order, per-member requirements/questions/acceptance
   and an exact plan revision. Do not duplicate canonical tasks or implicitly add
   later intake arrivals. Existing group plans can be revised with explicit member
   changes and retained history. Overlapping/stale selections must not overwrite
   independently progressed work; capture the new input even when planning needs
   selection clarification. Explicit Planning entry need not fabricate a completed
   Idea step. Both direct/group planning stop before source implementation, even
   under Auto; questions and future suggestions do not grant broader execution.

## Observable acceptance criteria

- “CSV + PDF; capture Excel for later” produces two current selections and one
  linked Intake item, never current Excel implementation scope; retry adds nothing.
- Option-only, text-only, selections-plus-text, edits to partial rounds and Unicode/
  Markdown all survive save/reload and CLI inspection with correct provenance.
- Changing “Excel later” to “SVG later” or withdrawing that request updates only
  eligible untouched Intake; a progressed/independently edited item is preserved
  with visible amendment context. Stale concurrent amendments refuse atomically.
- A resolved question is not asked again. A genuinely missing business decision
  is asked even if a skill offers a generic best practice.
- A zero-question plan can advance legitimately; no fabricated human answer or
  fake question is added just to satisfy the old contract.
- Comments and question changes invalidate only affected downstream evidence;
  discussion alone is not an unauthorized scope change. Activity includes actor,
  time and step movements; prior responses remain inspectable.
- Idea and Plan keep source/HEAD/tags unchanged and `voidra-plan` cannot implement.
- Planning 1/5/8 produces one linked plan covering exactly those items; other Intake
  is unchanged. “Capture and plan all” includes the new item and excludes later
  arrivals. A repeated operation creates no duplicate member, group or work request.
- Missing/changed displayed selection produces an actionable planning diagnostic
  while preserving captured input; no mandatory step-validation gate is introduced.
- Group plan updates retain individual item history, dependencies and scope. A
  plan-only request stops at its requested boundary regardless of project mode.

## Phase-only verification

Extend existing `packages/voidra/tests/{gates,schemas,planning,knowledge,task-workflow,writer}.test.ts`
and `tools/run-engine/tests/{architecture,lifecycles,guards}.test.ts`. Proposed
`mixed-answers.test.ts` checks combined answers, future-item idempotency and process
interruption through public APIs/CLI. Include stale question hashes, parallel
responses, unresolved dependencies, partial rounds and legacy fixtures.
Include amended/withdrawn future requests before/after consumption, concurrent
child edits and process death during amendment; verify original answer history.
Add proposed `group-planning.test.ts` at public API/runtime seams: one/selected/all
membership, same-command capture, stale ordinals, empty intake, overlap, later
arrivals, interrupted capture/group creation and planning-only scope preservation.

Run only affected files after the package build; run generator/lint checks for
changed skill/reference payloads. With both actual clients, test one unnecessary
question avoided, one necessary question persisted and one mixed answer resolved.
Use the installed P01 copy and matching checker, not a stale global skill.

## Failure, recovery and rollback

Project grouped writes must commit answer/future intake/activity together or recover
the same operation. Do not retry with new IDs after an ambiguous write. Preserve
earlier answers and exact approval history during rework. Rollback restores only
guarded original bytes; unsupported readers continue to refuse extended records.

## Documentation and hand-off

Update questions, action/idea, CLI/API and planning/gates docs, skill procedures and
generated examples. Preserve legacy gate documentation with explicit opt-in scope.
Record actual evidence in `docs/verification/skill-driven-p02.md`. M1 is reached
only when installed skill-only capture → examined idea → exact plan works.

## Execution log

`done` on 2026-11-20. [Evidence](../docs/verification/skill-driven-p02.md) records grouped membership, mixed answers, future intake and the plan-only boundary on both real clients.
