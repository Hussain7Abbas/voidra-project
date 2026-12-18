# SD-P07 — Reconcile outside work and resume reliably

[Tracker](main.md) · Needs: SD-P06 · Status: `in-progress`

## Objective and context

A developer can work outside Voidra, change clients, restart after interruption
and continue without reconstructing context or duplicating side effects. Existing
Sync, operation recovery, private indexes and nested-submodule journals provide the
baseline. This phase integrates the new workflow, mixed answers and user-store
receipts across those boundaries; earlier phases already test their own recovery.

## Requirements and exclusions

Cover D02, D09–D11, D13–D15 and D18 across both modes and edited workflows. Preserve comments,
questions, actor/time history and original intent. No automatic pushes, remote
tracker synchronization, concurrent agents editing one checkout or GUI work.

## Owned components and proposed changes

- Existing: `packages/voidra/src/{sync,knowledge,planning,writer,action-sequence}.ts`
  and new workflow/question/activity helpers.
- Existing: `tools/run-engine/src/{sync,sync-cli,run,runtime,git,submodules,lock}.ts`,
  Go/Plan/Sync procedures and generated goldens/recovery fixtures.
- Proposed: dependency-aware evidence invalidation and a consolidated skill/CLI
  attention/history view combining current stage, questions, blockers and receipts.

## Stories and concrete tasks

1. **SD-P07-01: Reconcile external changes (5 points; needs P06).** Inspect real
   reachable commits and dirty-file evidence through the existing Git adapter.
   Preserve confirmed answers; infer or propose changes with sources. For opted-in
   task execution, determine which intent/plan/implementation/QA/security inputs
   changed, invalidate affected results and route to the proper stage. Grilling
   asks only unresolved choices; Auto resolves permissible decisions with recorded
   assumptions. Sync itself remains planning-only: it never edits source, commits,
   approves or executes proposals. Accepted follow-ups remain Intake until selected.
2. **SD-P07-02: Resume across clients and interruptions (5 points; needs 01).**
   Exercise process death before/after answer grouping, intake creation, user-rule
   promotion, delegated decisions, stage reports and selected Git commits. Reconcile
   stable operation IDs before retrying. Preserve dead-owner verification, changed
   HEAD/tag/skill/context checks and nested submodule receipts. A second client reads
   the same portable records after legitimate ownership ends; no simultaneous-writer
   guarantee is implied. Missing global memory on another machine is handled by
   applicable fallback/question policy, not fabricated recalled facts.
3. **SD-P07-03: Explain the task's present state (3 points; needs 01–02).** Status/
   history output shows current step, pinned workflow/mode, pending questions,
   blockers/resume step, chosen skills, assumptions, comments, latest findings and
   actual evidence. Activity names actor/time, from/to stage and cause/operation.
   Existing source/Git history may be imported as observed evidence, never as a
   falsely known actor/timestamp for an unobserved file edit. Repeating Sync or
   recovery does not duplicate comments/events/intake/rules/commits.

4. **SD-P07-04: Recover a grouped planning request (3 points; needs P02 and 01–03).**
   Preserve the selected membership snapshot, stable IDs, original request, effective
   mode and plan-only/direct-step stopping point across interruption and client
   changes. Recover capture-and-group as one logical request without duplicated
   members, lost input or later intake arrivals leaking into the group. External
   changes to one member invalidate affected shared/per-member plan sections while
   preserving unrelated item histories and independently progressed work.

## Observable acceptance criteria

- Change a requirement externally after interruption: resume identifies stale
  downstream work, retains prior answers and reruns affected checks.
- Group planning resumes with the same selected IDs and request scope; changed
  ordinals or newly arriving Intake cannot silently change membership.
- An unrelated source edit remains intact and does not invalidate every task by
  default; an overlapping edit cannot be silently overwritten.
- A combined answer/future-intake operation recovers once, including after switching
  clients. Future work is never pulled into current acceptance criteria implicitly.
- An amended/withdrawn future request recovers once without recreating withdrawn
  work, overwriting an independently edited child or losing the answer history.
- A partial project/global promotion recovers once without requiring user-store
  files in a clone or storing home-specific paths as canonical task dependencies.
- QA/security rework and custom workflow changes preserve earlier findings and
  visibly identify which completion evidence remains current.
- Root and nested submodule commits preserve unrelated staging and reconcile
  interrupted commit intent without duplicate commits or automatic pushes.

## Phase-only verification

Extend existing `tools/run-engine/tests/{sync,recovery,contention,guards,meta-repo,git-history,planning-commit}.test.ts`
and package `sync`, `writer`, `conflicts` and `action-sequence` tests. Add proposed
`skill-workflow-recovery.test.ts` with real subprocess termination, separate user
homes, two sequential client labels and actual Git worktrees. Retain original
failed-run evidence; do not solve a failure by clearing locks or rewriting history.

Run affected tests and changed reference/generator checks. Use both actual clients
for interrupted continuation with an external requirement change, a mixed answer
with future capture, and a nested-repository recovery fixture. Inspect actual files,
allowed writes, commits/trailers, questions and run results rather than trusting a
model's final summary. Record model-limited/default retries under root policy.

## Failure, recovery and rollback

Stop on changed source/HEAD/tags, active owners or unresolved prepared operations.
Fix the failure mechanism and rerun the actual failed recovery operation under the
mandatory fix-verification policy. Retain receipts for user inspection; no manual
lock deletion or implicit abandonment of a prepared commit. Disable new scheduling
at a guarded boundary if necessary, leaving readable tasks and resumable journals.

## Documentation and hand-off

Update Sync/run architecture, attention/history guidance, format/CLI references and
scoped rules with actual invalidation and recovery semantics. Record evidence in
`docs/verification/skill-driven-p07.md`. Hand off the final candidate, full scenario
matrix and known limitations to P08; no publication is implied.

## Execution log

`in-progress` on 2026-11-20. Owner verification, review reconciliation and stable intake group identities are implemented. Live Codex-to-Claude QA recovery, the late mixed-answer handoff and Claude nested Git recovery passed. Codex nested recovery remains blocked by the fixture's sandbox boundary. See [current evidence](../docs/verification/skill-driven-p07.md).
