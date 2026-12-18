# SD-P01 — Install, initialize and capture without the desktop

[Tracker](main.md) · Needs: none · Status: `done`

## Objective and context

A person can install a complete local skill bundle, initialize a project, capture
an intake item and inspect its state without Electron, a package manifest or a
registry lookup during execution. Existing Go/Plan ownership and bundled validators
already work offline; development symlinks are not the supported user installer.

## Requirements and exclusions

Cover D01, D03, D16–D17, D19 entry metadata and foundational records for D10–D11. Freeze the opted-in
workflow envelope, default step IDs, optional release association, mode reference,
comment/activity identities and reader gate. Do not implement Auto, arbitrary
workflow edits, global-memory reuse, GUI controls or a public release here.

## Owned components and proposed changes

- Existing: `packages/voidra/src/{schemas,project,records,versions,migration,templates,planning,task-metadata,task-view,queue,cli,index}.ts`,
  owning package tests and generation; keep legacy paths intact.
- Existing: `tools/run-engine/src/{init,init-runtime,link,skills}.ts`,
  `scripts/generate.ts`, skills/init guidance, development/release-copy tooling.
- Proposed: public skill-workflow schema/state helpers under `packages/voidra/src/`,
  standalone bundle/install adapters under `tools/run-engine/src/`, and a generated
  root `install.mjs` in the standalone distribution artifact. These do not exist yet.
- The guarded standalone installer and its tests own the installation contract.

## Stories and concrete tasks

1. **SD-P01-01: Capture an opted-in skill task (5 points).** Add optional new
   metadata/state records and pure adapters for default Intake. Retain existing
   backlog/action identity and promotion provenance; expose capture/list/show,
   comment and history operations through the existing public CLI/helper boundary.
   Each mutation records actor, time, operation identity and relevant before/after
   state in the same project write. Task records do not require a package/version.
   Preserve rough/unclassified work without requiring a step, action type, title
   chosen by the user, approved plan or business validation. Missing routing details
   default to Intake. These are capture semantics, not relaxed write/owner checks.
   Proposed CLI spellings such as `voidra task capture/list/show` are finalized
   here and documented as implemented only after help/CLI tests pass.
2. **SD-P01-02: Initialize/migrate safely (5 points; needs 01).** New opt-in setup
   materializes the default workflow and project pointers. Existing-project setup
   previews exact changed bytes, preserves old records/history and requires explicit
   adoption. Set a coherent development reader minimum; inspect version alignment
   machinery without tagging/publishing. Add fixtures proving an actual older reader
   refuses the new contract, existing standalone projects remain valid, and no
   release version is fabricated. Preserve absent Git during planning and Intake.
3. **SD-P01-03: Install real copies offline (5 points; needs 01–02).** Produce a
   complete artifact from current source, matching bundled checker/runtime, licenses
   and templates. The standalone installer accepts explicit client and user/project
   scope, previews replacements, preserves edited/unmanaged copies without authorized
   replacement, rejects linked/escaping payload destinations and recovers partial
   placement. Update/uninstall touch only owned paths. Inspect actual supported
   client directory conventions before finalizing adapters; no remote fetch or
   execution during task runs. Test copies after removing access to the source clone.
4. **SD-P01-04: Record request intent without forcing a lifecycle (5 points;
   needs 01–02).** Add the context-aware routing envelope: capture-only, plan-only,
   explicit-step or full-workflow intent, optional target and stopping point,
   effective mode source and actor/time. Persist project default mode and support
   explicit overrides without editing that default. Mode-aware execution lands in
   P05. An unqualified request always captures, even if the saved mode is Auto.
   Explicit “plan”, “test” and “security test” requests can record their proper
   entry step now; P02/P04 implement those stage runners. Read/status/answer/comment/
   settings interactions remain associated with their existing context. Expose
   stable displayed intake references for later selected-set planning, retaining
   canonical IDs rather than using mutable list positions as permanent identities.

## Observable acceptance criteria

- A clean disposable home installs the genuine generated artifact for either
  supported client; repeat installation is a no-op and a corrupted bundle refuses.
- A fixture without `package.json`, source or Git can initialize, capture, comment,
  show history and pass its installed bundled checker with the desktop absent.
- Concurrent/stale capture refuses safely; no partial task/activity pair survives.
- A vague work request is captured with no “step not specified” error. The saved
  Auto mode neither starts it nor turns a plan-only request into implementation.
- A request/task override is recorded without changing the project default;
  targeted entry metadata and stable intake references survive save/reload.
- Existing projects are unchanged before adoption; a changed migration preview
  refuses. Older readers refuse without writing; completed history is byte-identical.
- Edited copies, unrelated installed skills and the other client remain intact.

## Phase-only verification

Use existing `packages/voidra/tests/{cli,schemas,migration,templates,planning,task-view,writer}.test.ts`
and `tools/run-engine/tests/{init,link,skills,bundled-validator}.test.ts` as affected
seams. Add proposed `skill-workflow.test.ts` and `standalone-install.test.ts` under
their owners, with real temp folders and injected homes. Tests cover install-copy
failure, exact preview changes, interrupted migration and genuine copied execution.
Add proposed `request-routing.test.ts` cases for unqualified work, project defaults,
request overrides, contextual control messages and explicit/deferred step intent.
Capture remains available when the work's eventual business/technical scope is unknown.

Build the package with `pnpm --filter voidra build`, run the selected existing/new
Vitest files with `pnpm exec vitest run`, regenerate changed contract/runtime assets
with `make gen`, then `make gen-check` and targeted Biome/type checks. These commands
are planned, not run by this document. Perform a focused actual-client install/init/
capture check for both clients using root restrictions, after assets are current.

## Failure, recovery and rollback

Use prepared project-operation journals and staged install/backup receipts. Never
overwrite outside edits on rollback or silently downgrade a reader. Before adoption,
removal of new defaults leaves the old project unchanged. After new writes exist,
restore a verified pre-migration snapshot only when no intervening work is lost;
otherwise retain the new reader and provide a recoverable diagnostic. A user-store
failure must not damage project data or other installed skills.

## Documentation and hand-off

Update README, skill install/init guidance, format/API/generated references,
compatibility and scoped AGENTS rules for actual new behavior. Add evidence at
`docs/verification/skill-driven-p01.md` only after execution. Hand off the installed
capture fixture and fixed schema/read-minimum decisions to P02.

## Execution log

`done` on 2026-11-20. Both live clients, the copied bundle and old-reader refusal
are recorded in [verification](../docs/verification/skill-driven-p01.md).

2026-11-21 installation follow-up. The requested local install exposed invalid
line endings in the standalone `skill setup` instruction pointers. Correct
newline emission and pointer detection, recover the previous generated form,
and verify existing text, repeat setup, and both copied helpers before installing.
Twelve focused tests passed. The six checked skills installed for each client;
both installed helpers passed the existing-project smoke checks.
