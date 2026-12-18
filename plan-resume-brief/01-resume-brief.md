# RB-P01 · Compact resume brief and stale-plan routing

[Plan](main.md)

**Prerequisites:** Explicit start and the verified skills-first development baseline.

**Execution log:** `done`, 2026-12-18. Started on `develop` using the existing skills-first development source.

## Objective

Give either coding client the same bounded, actionable view of one work item. Make the stale-approval message actionable using Voidra's guarded Planning workflow.

## Work

1. Add focused regressions before wiring the feature. Exercise the public task CLI and the owned stage boundary with real temporary `.voidra/` records and Git when relevant. Capture the existing rejection of a mismatched plan and the current inability to reopen it on the same task.
2. Add `task brief <id>` alongside `task show`. Reuse validated selected-task data and the pinned workflow definition. Use the same plan digest calculation and matching rule in the brief, authorization, and write-stage guard. Keep the full display and current command contracts intact.
3. Return the ID, title, task revision, current stage and status, effective mode, original scope and any stopping point, approval state and short reason, and one next action. Include the full plan digest and prior approved digest when relevant. Show counts and a few short references for current blockers, unresolved questions, or group prerequisites when relevant. Point to `task show <id>` for omitted detail. Keep text and JSON within 2 KiB of UTF-8 including newline. Preserve full IDs and revision values, and truncate only display text at valid character boundaries. Brief output excludes owner tokens, private lock contents, absolute host paths, raw memory, and unrelated work.
4. Cover fresh approval required, stale approval, ready to continue, waiting on user input, blocked, owner/recovery pending, plan-only and terminal work. Use actionable steps, including a clear stop when a lock or pending recovery makes readiness uncertain. A stale approval takes precedence over a stored `ready` status. The brief makes no writes and grants no permission to execute or approve.
5. Wire an explicit revision-checked reopening path into `task plan <id> --revision <current>` for a stale-approved item waiting at its initial write stage. Keep the existing Intake behavior. Check for incompatible state and conflicting locks through existing helpers, and atomically move the item to ready Planning and preserve the prior receipt in history. Keep intent, task ID, original request, workflow and mode. Let `save-plan` and `skill authorize` handle review and authorization of the revised version. Preserve the historic actor, timestamp, authority, and digest. Current approvals, active owners, pending recoveries, completed work and work already implemented remain outside this reopening path. Use the revision and guarded writer so a repeat or concurrent change cannot reuse the old decision or duplicate the history.
6. Keep the brief optional in the installed Go and Plan guidance. Support direct resume from the saved `.voidra/` task, with `task show` available for the current revision and exact details. Plan mode keeps its own stopping boundary. Update the CLI reference and regenerate the bundled skill guidance.

## Expected files and verification

- `packages/voidra/src/cli.ts`, `skill-workflow.ts`, `skill-planning.ts`, and `skill-workflow-schema.ts` under the same source root as needed. Reuse shared revision logic and the expected-hash writer. `tools/run-engine/src/skill-stage.ts` owns runtime enforcement. If an additive history field is needed, verify older-record parsing and existing guarded behavior with the previous checker/runtime before deciding whether a reader contract bump is warranted.
- Extend `packages/voidra/tests/skill-workflow.test.ts` and `tools/run-engine/tests/skill-stage.test.ts` or their closest existing CLI test files. Cover no-write reads, stale and current revisions, same-task reopening, repeat and concurrent attempts, active ownership/pending recovery, mode and scope preservation, history, unknown/legacy IDs, long Unicode fields and large histories. Test both a plan change after generating a brief and a plan change before reading it. Both must fail at the write boundary before lock acquisition or source effects. Test that plan-only and custom workflows keep their existing behavior.
- Run the focused workspace tests on those files with the pinned pnpm, targeted Biome checks, `make gen` and `make gen-check`. Verify generated output changes come from the public source and guidance. Record commands and results here. Full regression and live clients belong in RB-P02.
- Update `docs/format/cli.md`, the installed workflow references and any affected format or run documentation. Regenerate derived references where relevant. Update scoped `AGENTS.md` only if maintained behavior or tooling rules change.

## Exit criteria and rollback

- A brief read preserves project bytes, source, Git HEAD/index/tags and locks. Text and JSON render the same gate and satisfy the byte limit on representative and oversized histories.
- A mismatched approval cannot start implementation even with the current task revision. A stale task revision independently fails. Reopening preserves A as history and permits approval of B through the existing explicit gate. No work advances beyond its authorized scope.
- If the brief needs to be withdrawn, remove the additive command and its skill references together and regenerate the bundles. Preserve already recorded historical receipts and exact runtime enforcement for existing tasks.

## Execution evidence

The baseline reproduced both gaps: `task brief` returned an unknown-command error, and both attempts to reopen the stale task were refused. The pre-existing runtime already refused both a stale task revision and a current task revision backed by a stale approval. After the change, all 15 focused tests passed on Node 24.13.0 and pnpm 10.30.3. The focused suite covered read-only bounded output, active ownership and prepared-journal blocking, concurrent reopening, history preservation, and fresh approval. Scoped Biome, generated checks and bundled validation passed. Final installed verification is tracked in RB-P02.

After the user made the brief optional, the focused tests passed again. The installed smoke checks completed a task directly from its `.voidra/` record with either client bundle. [Follow-up evidence](../docs/verification/resume-brief.md#optional-brief-follow-up)
