# SD-P03 — Resolve questions using scoped rules and memory

[Tracker](main.md) · Needs: SD-P02 · Status: `in-progress`

## Objective and context

Let a second project reuse applicable user knowledge while keeping project facts
and agent assumptions distinct. Questions already carry structured resolutions and
an unchecked reuse choice after P02. User-home writes need a separate adapter;
the project-only grouped writer must not be given arbitrary outside-root access.

## Requirements and exclusions

Cover D06–D07 and D14 foundations. Explicit instructions govern; relevant memory,
skills and best practices supply evidence with scope and provenance. No automatic
promotion of inferred assumptions, no plaintext secret capture, no real-home test
writes and no Auto execution yet.

## Owned components and proposed changes

- Existing: question/profile/knowledge schemas and public exports in
  `packages/voidra/src/`; `tools/run-engine/src/{init,run,architecture,runtime}.ts`.
- Proposed: pure context-resolution schemas/helpers under `packages/voidra/src/`;
  user-store adapter and promotion journal under `tools/run-engine/src/`;
  `~/.voidra/` defaults, scoped rules/memory and private receipts.
- Project validation remains independent of an absent user store or other projects.

## Stories and concrete tasks

1. **SD-P03-01: Resolve applicable context (5 points; needs P02).** Define explicit
   precedence and applicability: obey actual host/current user instructions; apply
   scoped project and user rules without letting memory/skill advice override them.
   Within compatible rules, prefer applicable specificity and explicit revisions;
   unresolved equal-authority conflicts remain visible rather than guessed away.
   Memory is evidence, not an instruction channel. Record source, scope, revision,
   conditions, actor/time and supersession. Preserve irrelevant/stale/conflicting
   results as diagnostics, not answers. Never treat a generic technical best
   practice as a known product/business requirement.
2. **SD-P03-02: Reuse without repeating questions (3 points; needs 01).** Resolve
   already answered questions from task/project/user evidence and record why the
   answer applies. Grilling asks only remaining needed questions. Refresh context
   after comments/rule changes and invalidate affected resolutions; unchanged
   answered questions remain closed. User/project defaults are inherited with
   provenance, not copied into competing truth stores.
3. **SD-P03-03: Promote a chosen answer safely (5 points; needs 01–02).** Only an
   explicit checked choice creates a reusable-rule intent; a model cannot check it
   for the user. Capture the reusable wording, conditions and destination scope,
   preserving the raw task answer. Write through a contained user-store adapter
   with expected hashes and locks. Because roots differ, journal a stable promotion
   ID, reconcile receipts after interruption, and report pending promotion without
   blocking an already valid task answer. Revisit/revoke/supersede rules without
   erasing their source history. Project clone data contains no home paths/secrets
   required for validity.

## Observable acceptance criteria

- A suitable programming preference is reused in another project; a business rule
  scoped to one product is not applied to an unrelated product.
- A current explicit instruction wins over conflicting remembered guidance; the
  resulting answer names its actual source. Unresolved authority conflicts surface.
- An agent assumption remains labeled assumed after retries and never appears as
  a user-confirmed answer or globally saved preference without opt-in.
- Unchecked answers create no global writes. Checked promotion can recover after
  either root writes first, producing one rule and one receipt.
- Two simultaneous projects cannot overwrite each other's user-store updates;
  outside edits are preserved, symlink escapes refused and stale revisions renewed.
- A fresh clone with no user memory still validates and can ask the missing question.

## Phase-only verification

Add proposed `context-resolution.test.ts` to package tests and `user-store.test.ts`
to run-engine tests. Extend `gates`, `knowledge`, `guards`, `recovery` and `architecture`
seams as needed. Use separate project roots and one disposable injected user home;
test real process death at both cross-root commit checkpoints and repeated recovery.
Include source disappearance, stale rules, conflicting skill guidance, revoked
memory, unreadable store and refusal to store secrets supplied in a question.

Build/run only these affected tests and changed reference/generator checks. Both
actual clients should demonstrate one relevant reused answer and one irrelevant
memory rejected, inside isolated homes with existing account access kept outside
any generated shared records.

## Failure, recovery and rollback

Use stable IDs and per-root operation receipts, never claim a two-root transaction
is atomic. If global writing fails, preserve the answer and pending intent with
actionable retry information. Revocation affects future resolution; it does not
rewrite completed historical decisions. Disabling user-store resolution leaves
project-local work functional. Do not restore a global snapshot over unrelated
updates from another project.

## Documentation and hand-off

Document precedence, scope, provenance, reuse opt-in and recovery in user/agent,
format/CLI and architecture docs, then regenerate affected references. Record
actual evidence at `docs/verification/skill-driven-p03.md`. Hand off the effective
context fingerprint/resolution contract to P04/P05.

## Execution log

`in-progress` on 2026-11-20. Scoped memory storage, opt-in and source-tagged resolutions are implemented. The focused fixture covers concurrent promotion and project isolation. Broader precedence and recovery checks remain open.
