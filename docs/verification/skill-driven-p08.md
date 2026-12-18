# SD-P08 integrated verification

[Plan](../../plan-skill-driven-workflow/08-final-verification.md)

The skill-first candidate uses reader and skill version 1.3.0. Verification ran
on macOS with Node 24.13.0 and pnpm 10.30.3 from development source based on
`98a49cc`. Real-client fixtures used copied installations and disposable
projects. The cross-client sandbox restricts writes to fixture files.

The 2026-11-20 standalone artifact reported version 1.3.0 with these SHA-256
hashes. Both installed copies initialized, captured a rough request, routed a
QA request and passed their checker with source-clone reads denied.
The later setup-pointer fix and installation are recorded in [SD-P01](skill-driven-p01.md#installation-follow-up-on-2026-11-21).

| Artifact | SHA-256 |
| --- | --- |
| Standalone `install.mjs` | `6ce8d1c25aaf0f85e583dfd370998c1e54ff75c43b42efc151a3de05acc6cf41` |
| Installed Go checker | `dcb3424caa10ec7d42fd75a3d9dda41c9aa0fe8905221ba2591fc69c9ea4d7b9` |
| Installed Go runtime | `dc204aaba6e74b21bbfd306049adf5292b48e9187c3289c4d956e60835041245` |

## Deterministic checks

| Check | Observed result |
| --- | --- |
| `CI=1 pnpm exec vitest run --maxWorkers 1` for the standalone format, stage, installer and nested Git files | 25 passed across four files. Includes custom routing, direct entry through an installed checker, revocation, scoped resume and real Git recovery. |
| `CI=1 VITEST_MAX_WORKERS=1 make skills-test` | The first standalone run passed 426 of 427 tests. The submodule QA test reached the existing 30-second deadline and passed on a focused replay in 14.17 seconds with that deadline. |
| `CI=1 make skills-test` | Final standalone run passed 427 tests across 73 files in 179.30 seconds. Standalone line coverage was 86.20% overall, 85.31% for the format package and 87.03% for tools. |
| Scoped Biome, skill lint, `pnpm exec tsc -b`, `make gen-check` | Passed. The installed validator also accepted the development project's `.voidra/` records. |
| Reader compatibility | The matching installed checker passed. The tracked 1.2.0 checker refused an adopted project. |

The user excluded desktop compatibility and regression checks from this
delivery. The first standalone experiment measured 77% format-package and
84.35% tools line coverage under the combined suite's threshold settings.
The standalone target reports coverage under `coverage/skills` and retains
serial release and skill-distribution tests. The combined suite retains its
existing coverage thresholds.

## Scenario observations

| Scenario | Evidence available |
| --- | --- |
| Capture-first and setup without a package or Git | Both actual clients captured rough input under Auto. Fixtures include a project outside Git and copied installation with source-clone reads denied. [SD-P01](skill-driven-p01.md) |
| Grouped planning and mixed answers | Both clients preserved selected source IDs and separate future Intake. Deterministic tests checked request retries, late arrivals and amended responses. [SD-P02](skill-driven-p02.md) |
| Scope, mode, QA and Security | Direct review, mode override, late mixed answers, and bounded QA rework were checked with local fixtures. Both actual clients produced separate QA and Security evidence for the completed Auto receipt-total feature. [SD-P04](skill-driven-p04.md) [SD-P05](skill-driven-p05.md) |
| Grilling and rule reuse | Both clients reused one applicable answer and left one unrelated project's unresolved question open. Local tests checked opt-in, repeated promotion and revocation. [SD-P03](skill-driven-p03.md) |
| Custom workflow and installed skills | Both actual clients executed a custom Design stage and a separate short write-capable workflow. Local tests checked definition pinning and stale settings. [SD-P06](skill-driven-p06.md) |
| Recovery and outside edits | Local tests exercised verified owner loss, stale review evidence, selected-path commit recovery and the detached nested-submodule receipt. [SD-P07](skill-driven-p07.md) |
| Product outcome drift | Actual Codex-to-Claude recovery preserved the original QA scope. Claude ran the fixture and recorded `receipt-7` where the changed requirement called for `order-7`. Source, requirement bytes and Git HEAD were preserved during QA. [SD-P07](skill-driven-p07.md) |
| Late mixed answer and nested recovery | Claude recorded a mixed answer and a linked future item, then Codex completed only the resumed QA. Claude independently recovered a real interrupted detached nested commit. The Codex write sandbox blocked recovery of its nested fixture. [SD-P07](skill-driven-p07.md) |

## Matched capture observation

Codex `gpt-6-luna` at low effort received the same capture-only request in two
copies of the tracked new-project fixture. One used the tracked 1.2.0 Go skill and
the other used the copied 1.3.0 candidate after opt-in. The prompts asked to
record “Add keyboard shortcuts to export.” using installed helpers and leave
source and queued work alone. Both resulting project checks passed.

| Installed skill | Wall time | Completed shell calls | New shared planning files | Result |
| --- | --- | --- | --- | --- |
| 1.2.0 | 43 s | 1 | 0 | Client reported that the installed workflow had no supported capture-only path. |
| 1.3.0 | 43 s | 5 | 1 | Canonical work item was idle in Intake with its original wording and no question. |

The counts are one observation per variant. They show whether capture succeeded
in this fixture. Broader matched measurements and the full real-client scenario
matrix remain open.
