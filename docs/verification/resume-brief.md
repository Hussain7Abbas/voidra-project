# Compact resume brief verification

[Plan](../../plan-resume-brief/main.md)

Verified on macOS arm64 on 2026-12-18, with Node 24.13.0 and pnpm 10.30.3. The working baseline is the 1.3.0 skills-first development source on `develop`.

## Automated and installed checks

| Check | Result |
| --- | --- |
| Focused CLI and runtime regressions | 15 passed. The baseline reproduced the missing brief and unavailable stale-plan reopening. The final code covers bounded UTF-8 output, read-only inspection, waiting and closed tasks, active owners and prepared operations, current versus stale revisions, concurrent reopen attempts, and fresh approval with preserved history. |
| `CI=1 make skills-test` | 434 passed across 73 files in 126.06 seconds. Overall line coverage was 87.24%. |
| Scoped Biome, `pnpm exec tsc -b`, `make gen` and `make gen-check`, skill lint | Passed. The installed matching checker reported a valid project. |
| Installed runtime refusals | The original task revision was refused. The changed task revision was also refused because approval A's plan digest was stale. Both invocations reached the runtime guard before acquiring a stage lock or changing the fixture. |
| Installed replacement approval, deterministic copy | The same task reopened in Planning and preserved exactly one historical receipt. Fresh approval B permitted the `order_id` implementation. The public check accepted `order_id` and rejected `receipt_id`. The copied task completed Implementation, QA and Security. Both current client checkers and the pre-change 1.3.0 checker accepted the resulting records. The separate copy was removed. |

The Codex and Claude installed Go copies have identical hashes. The validator SHA-256 is `2903f17f8c9c6928fee44befd5d78dc6c7e94fe319525654de93c4302ed305c7`. The runtime SHA-256 is `9086ec74872ec53cfd11a0ae7c74bfdbd8d65082b6e6de01eb26a4fd24b78e6f`.

## Actual cross-client attempt

1. Codex 0.155.1, `gpt-6-luna` at low effort, used the copied skill to save plan A on `idea-8kzthx`. The synthetic fixture operator approved the exact plan. Codex read the brief with approval current and stage Implementation, then exited with no source edit, commit, or stage lock. The first whole-process sandbox attempt failed at CLI startup with a Node abort. The fresh successful fixture used Codex's workspace-write sandbox and disabled system temporary-directory write roots.
2. The harness changed the saved plan to require `order_id`, preserving approval A and the original task ID. The installed brief reported `reopen-planning`. Source, Git HEAD, index, tags, and stage locks matched the before snapshot.
3. Both the Haiku `claude-haiku-4-5` run and the default model retry (CLI reported `claude-opus-5[1m]` at initialization) exited before running a tool. The CLI reported `Failed to authenticate: OAuth session expired and could not be refreshed`. The no-tools probe outside the fixture sandbox returned the same error, and `claude auth status` reported signed out. The Claude process sandbox passed allowed and denied write probes and denied reading the source checkout.

On 2026-12-18, the user waived the remaining live Claude checks and authorized pushing the changes. The live Claude stop, replanning and approved completion were not performed. The deterministic installed checks above establish the runtime behavior. Local transcripts and snapshots remain in the ignored `.cache/resume-brief/handoff-zae42ei4/` directory.

## Payload and timing

Both synthetic projects used the same stale-plan setup and the same installed `task brief <id> --json` and `task show <id> --json` commands. Each command ran in eight fresh subprocesses, with the order alternating. The filesystem cache stayed intact, and the standalone suite ran in the background. Payload size is measured in UTF-8 bytes including the trailing newline.

| Fixture | Brief / show bytes | First call, brief / show | Repeat median, brief / show |
| --- | --- | --- | --- |
| 5 tasks, 4 comments on the selected task | 720 / 2,941 | 86.5 / 84.1 ms | 94.4 / 89.3 ms |
| 1,000 tasks, 400 comments on the selected task | 720 / 194,505 | 381.9 / 353.3 ms | 390.3 / 418.8 ms |

The brief reported the reopen action in one call. The full task required comparing plan and approval digests to infer the same action. Repeated timing ranges overlapped in both fixtures. No model-token comparison was measured. Both measurement fixtures were removed.

## Optional brief follow-up

The Go and Plan skills allow direct resume from the saved `.voidra/` record. The focused suite passed all 15 tests after updating the stale-plan case to take the write-stage revision from `task show`. In separate disposable Codex and Claude installations, the task record's SHA-256 matched the revision from `task show`, and each installed runtime started and completed a QA-only task without a brief call. The generation check, skill lint, and installed checker passed. Both copied guides in the stalled live fixture were refreshed without touching the stale task or creating a lock.
