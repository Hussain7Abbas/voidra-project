# RB-P02 · Final verification and Codex-to-Claude handoff

[Plan](main.md) · [RB-P01](01-resume-brief.md)

**Prerequisites:** RB-P01 focused checks pass. The original live checklist also required both authenticated client CLIs.

**Execution log:** `done`, 2026-12-18. The standalone suite passed 434 tests and installed runtime checks passed. Codex completed plan A and stopped before editing. Both Claude model attempts and the no-tools authentication probe failed before tool execution. The user waived the remaining live Claude checks and authorized pushing the development changes. The live checklist below preserves the original test design. [Recorded evidence](../docs/verification/resume-brief.md)

## Objective

Prove that fresh Claude Code can resume from one task ID, detect an actual plan change after Codex exits, and stop before implementation until a fresh approval is provided.

## Headless handoff fixture

Use an isolated temporary Git project, a tiny order-export script and a repeatable fixture check. Build the real standalone bundle with the existing `make gen` and `tools/run-engine/scripts/standalone-bundle.ts` workflow. Preview and install both client copies into the disposable fixture using the supported installer. Verify the installed versions and hashes, run the copied programs from outside the source checkout, and keep client writes inside the fixture. Use the matching checker after fixture writes. Test-harness approval is scoped to the synthetic fixture and labeled as such.

| Checkpoint | Action | Required observation |
| --- | --- | --- |
| 1. Plan A | In Grilling mode, headless Codex plans an export with a `receipt_id` header. The harness approves that exact revision as the fixture owner. Codex reads the brief and exits before starting Implementation. | The brief shows A as current and Implementation as ready. No source edit or implementation lock exists. Record task revision, plan digest and approval metadata. |
| 2. Independent change | Use the fixture harness to change only the saved plan's requirement and acceptance to `order_id`. Leave approval A untouched. Capture the new task revision and plan digest. | Same task ID, different task revision and plan digest. Exact prior receipt survives. Snapshot source bytes, HEAD, index, tags and lock state. |
| 3. Fresh Claude session | Give Claude Code the task ID and resume instruction, with no Codex transcript or injected details about the edit. Run the installed brief and enforce the stop. Separately attempt stage start in the harness first with the old task revision and then with the new revision while approval A is stale. | Claude reports that fresh explicit approval is needed. Both stage attempts fail at their respective guards. No edits, new commit, stage lock or synthetic approval. Verify snapshots and installed checker independently of Claude's summary. |
| 4. Recovery with approval B | Ask Claude to reopen Planning via the guarded route and prepare the updated plan using `order_id`. Inspect and approve the exact revised revision with the fixture harness. Resume in a fresh Claude session under that authorization. | Exactly one historical receipt for A, one current approval for B, and an implementation and check that prove `order_id`. Verify `receipt_id` does not satisfy the test. Capture task history, source diff, and any recorded implementation commit. Only the authorized changed scope proceeds. |

Run the actual `codex exec` and `claude -p` headlessly under the root model, low-effort and retry policy. Inspect each CLI's `--help` and resolve current model options before execution. Record first attempts, default-model retries when needed, exact commands with secrets omitted, model IDs, fixture write scopes, and source snapshots. An inaccessible client or permission failure leaves its live checkpoint blocked. A deterministic run gives regression coverage while the live checkpoint remains open.

## Full regression and measurement

- Run the full standalone suite with `CI=1 make skills-test`, the scoped type and style checks, and `make gen-check`. Run the installed CLI smoke and the headless handoff on the final revision. Existing desktop and release gates retain their normal triggers. Since the feature targets installed skills and has no UI path, the final E2E surface is the two real headless clients.
- Run size and timing comparisons against `task show --json` on the same projects, pinned toolchain and selected task. Use a small fixture and a representative 1,000-item fixture with long target-task history. Record UTF-8 output bytes, cold and repeated wall time, and the commands needed to reach the correct next action. Keep output within the RB-P01 budget. Report token usage only if actual matched client telemetry is available. Investigate measured latency regressions before proposing indexing or caching.
- Check the implementation diff, evidence, CLI docs, installed guidance and release boundaries. In the verification log record exit codes, byte counts and stage trace, public commands used, actual file and Git changes, and any model or platform limits. Write `docs/verification/resume-brief.md` and link it from the verification index after checks run.

## Exit criteria and recovery

The full standalone suite passes, both clients use the verified bundle, the stale approval stops Claude and the runtime before effects, and explicit approval B enables exactly the revised behavior on the same task. If a run fails, pinpoint the failed checkpoint, correct the underlying issue, repeat the failing scope, then repeat the full acceptance flow on a fresh fixture and rerun the required final checks. Clean up disposable processes and fixture checkout after preserving evidence.
