# Skill-driven Voidra implementation plan

Requested 2026-11-20. Developed by isCoded.

**Execution: authorized. SD-P08 standalone regression passed. Live verification limits are recorded in the phase evidence.**
The user authorized implementation through final testing on 2026-11-20.
Phase status reflects actual implementation and verification.
No version release, tag, publication, push or real-home installation is requested.

## Goal and product boundary

Make Voidra an installable, skill-driven workflow that carries work from intake
to verified completion through the user's coding agent. The project directory
holds authoritative work records; the user's OS-level directory holds reusable
defaults, rules and scoped memory. The full experience must work with the desktop
closed or absent. GUI adaptation is future scope.

The initial audience is solo developers. The problems are product drift despite
individually successful tasks, repeated/lost context and unclear work status.
There is no independent customer-demand or performance evidence for this proposal.

[VISION.md section 21](../VISION.md#21-skill-driven-workflow-direction--2026-11-20)
records the same accepted product direction. This plan is the execution checklist,
not a second issue ledger. Existing `.voidra/` IDs and records remain canonical;
do not create duplicate issues for every checklist entry. The repository's current
personal queue is empty, so this planning task does not select an unrelated action,
fabricate a run or approval, or change existing action history.

## Accepted decisions

| ID | User decision | Implementation coverage |
| --- | --- | --- |
| D01 | Skills are the core product; GUI is an optional future interface. | SD-P01–P08 |
| D02 | Start with solo developers and preserve intent across tasks/sessions/agents. | SD-P02, P04, P07 |
| D03 | Default workflow: Intake → Idea → Planning → Implementation → QA → Security → Completed. Intake only records input; Idea examines business logic/alignment. | SD-P01, P02, P04 |
| D04 | Steps and transitions are editable to fit the user's workflow. | SD-P06 |
| D05 | Steps may have assigned skills; the executing agent may use any needed installed project/OS skill. Voidra adds no skill whitelist or selection-approval gate. | SD-P04, P06 |
| D06 | Auto answers unresolved questions and executes unattended using applicable user rules, memory and installed skills. | SD-P03, P05 |
| D07 | Grilling consults applicable rules, memory, skills and best practices first, then asks only necessary unresolved questions. | SD-P02, P03 |
| D08 | Flag task/product-direction conflicts, explain them, and allow the task or direction to change. Auto records its delegated resolution; Grilling asks when unresolved. | SD-P02, P05 |
| D09 | QA/security failures route to the appropriate earlier step, then affected checks repeat. | SD-P04, P07 |
| D10 | Blocked retains the resume step; needs-user-input is an independent flag at any step. | SD-P02, P04, P07 |
| D11 | Preserve questions, offered options, selected/custom answers, comments and actor/time activity including moves. | SD-P01, P02, P07 |
| D12 | Questions support single selection, multiple selections, free text, and selected options together with custom text. | SD-P02 |
| D13 | An answer can guide current work and request separate future intake items in the same response. | SD-P02, P07 |
| D14 | An unchecked-by-default per-answer choice opts into reuse across projects/global rules. | SD-P02, P03 |
| D15 | Work done outside Voidra can be reconciled without losing decisions or history. | SD-P07 |
| D16 | Persist a default Auto/Grilling mode in project settings; the user can explicitly override it for a request/task/group without changing that default. | SD-P01, P05 |
| D17 | New work input without an explicit target step goes to Intake. Missing step/type/plan must not prevent capture or trigger execution, including in Auto. | SD-P01, P05 |
| D18 | Plan one intake item, a selected set (for example 1, 5, 8), or the whole intake as one group; support capture-and-plan in the same request. Planning does not authorize implementation. | SD-P02, P07 |
| D19 | Explicit intent can create/start a task at the requested step: “plan for”, “test” or “security test”, without mandatory passage through earlier steps. | SD-P01, P02, P04, P06 |
| D20 | Deliver and verify the skills, CLI, format and runtime independently. Desktop compatibility and Electron verification are outside this implementation. | SD-P01, P08 |

The spoken term “user roles” is interpreted as user rules/instructions from the
surrounding context, not a new role-based access-control feature. If that meaning
changes, revise D06 and the affected phases before implementation.

## Request routing and grouped planning

Clarified by the user after the experience walkthrough on 2026-11-20. The project
stores its default mode, but mode does not determine the requested work scope.
An Auto project still captures unqualified new work into Intake; it does not
automatically start implementation merely because the mode is Auto.

| Example request | Intended result |
| --- | --- |
| “Add receipt exports” | Capture Intake with original wording; no required step selection or execution |
| “Make a plan for receipt exports” | Record the request and enter Planning; stop at a plan, even in Auto |
| “Add receipt exports to Intake and plan the whole intake” | Capture first, then form one planning group including that new item and the intake snapshot |
| “Plan intake tasks 1, 5, 8” | One shared plan with those members, their individual acceptance and dependencies; no other intake items included |
| “Test checkout” | Create a QA task against existing checkout behavior, with scope limited to requested testing |
| “Security test checkout” | Create a Security task against existing checkout source/configuration, without fabricating prior implementation/QA |

Routing is contextual intent interpretation, not keyword-prefix matching. Questions,
answers, comments, status queries and workflow-setting commands refer to their
existing context; treating them as unrelated new work is not intended. This
conversation/control distinction is an implementation interpretation to document
and test, not a reason to gate raw work capture. If the destination is unclear,
preserve the input in Intake first rather than refusing it with “step not specified”.
Keep ordinary containment, ownership and structural integrity checks.

Grouped planning references existing canonical items instead of duplicating them.
Bind numeric selections to a displayed list snapshot and stable IDs. “Whole intake”
means the intake at request time, including an item created by the same command;
later arrivals are excluded until explicitly added. Preserve each member's original
request, questions, acceptance criteria and dependencies alongside shared decisions,
ordering and the group's plan revision. A planning group is a plan artifact, not a
second task ledger or automatic merger of all implementation scopes.

For an explicitly targeted step, record the entry point, existing source baseline,
authorized scope and requested stopping point. Earlier steps are not prerequisites
simply because they appear in the standard workflow. Missing information may create
an appropriate question/blocker after capture, but no synthetic plans, approvals or
implementation runs are invented. Completing a test-only request proves that scope;
it does not prove completion of a separate implementation task. Findings may become
linked future Intake items; repairing code requires corresponding execution intent.

## Scope and exclusions

In scope: standalone install/update/uninstall, new/existing project initialization,
capture/status/answers/comments/history, request routing and grouped intake planning,
explicit step entry, stage execution through supported agents,
Auto/Grilling, scoped rules/memory, skill discovery, editable workflows, separate
QA/security, external-work reconciliation, offline validation and recoverable writes.

Out of scope: renderer, menus, panels, desktop onboarding, app-driven execution,
new GUI workflow controls, cloud services, marketplace downloads, automatic skill
installation merely because a task needs one, general-purpose multi-agent scheduling,
new issue-tracker integrations, new desktop platforms, and public release work.
Project/OS skill discovery means installed skills, not unrestricted filesystem
crawling or downloading code. Skills keep their normal host permission boundaries.

Ship the standalone installer independently of Electron. The user excluded the
desktop app, its compatibility adapters and its regression suite from this
implementation. The existing desktop build and release workflow is managed
separately.

## Repository evidence and gaps

Baseline inspected on `develop`, with a clean working tree and Node 24.13.0 /
pnpm 10.30.3. These are inspected facts, not a fresh test-suite result.

| Existing seam | Evidence and required change |
| --- | --- |
| Standalone skills/runtime | `skills/voidra-go/`, `skills/voidra-plan/`, `tools/run-engine/src/run.ts` and `runtime.ts` already implement owned offline execution; extend rather than replace them. |
| Questions | `packages/voidra/src/schemas.ts` and `gates.ts` currently store mutually exclusive choice/text/delegation; combined answers need a reader-gated extension. |
| Planning | `task-workflow.ts` requires a nonempty answered frontier even if context is sufficient. Remove that requirement only for the new opted-in contract. |
| Lifecycles | `lifecycle.ts` permits overrides only within a fixed stage enum and mandatory human gates. New editable stages and delegated decisions need distinct semantics. |
| QA/security | `publishQuality` currently combines both in one owned report. Split the new workflow's stages and invalidate evidence when relevant inputs change. |
| Release dependency | `task-metadata.ts` requires a package release outside Backlog for tracked tasks. Skill-first work must operate without `package.json` or invented versions. |
| Installation | `tools/run-engine/src/link.ts` provides development links; the guarded user installer lives in `apps/desktop/src/main/skill-installer.ts`. A supported standalone install path is missing. |
| Generated distribution | `tools/run-engine/scripts/generate.ts` bundles six matching runtimes/checkers; retain exact-source generation and offline validation. |
| Recovery | Existing run locks, expected hashes, private journals, root/submodule commits and Sync provide the recovery foundation. |
| Platform support | `process.ts` has a macOS helper and `ps` fallback. This is not verified Windows/Linux support. Initial verified host remains macOS; additional claims require actual runners. |

Historical evidence: [workflow](../docs/verification/task-workflow.md),
[meta-repository recovery](../docs/verification/meta-repos.md),
[agent differences](../docs/agents.md), and
[compatibility](../docs/compatibility.md). Existing profile answers include stale
inferences; they are not new confirmed requirements. Update affected profile
answers through the guarded helper during the implementation phase that establishes
the replacement behavior; do not broadly “confirm” inferred profile content.

## Architecture and compatibility constraints

1. Keep `packages/voidra` responsible for records, validation, pure workflow/policy
   resolution and guarded project writes. Keep process, Git, skill discovery,
   user-home storage and installation adapters in `tools/run-engine`; do not add
   Electron or authenticated-agent dependencies to either contract.
2. Extend format 1 additively with an explicit skill-workflow opt-in and minimum
   reader. New state must not broaden legacy enum meanings silently. Preserve
   legacy lifecycles, human approvals, IDs, terminal history and unknown fields.
   Older standalone readers must refuse new projects before mutation.
3. Define a new workflow-state envelope referencing immutable workflow revisions.
   Existing ideas/actions remain the records: Intake uses backlog capture; promotion
   retains provenance and yields one visible work item. Do not create a competing
   `.voidra/tasks/` ledger. Legacy compatibility fields cannot authorize new runs.
4. Make target release optional for opted-in skill work. Release planning remains
   optional and separate; no synthetic package/version just to run a task. Do not
   relax the existing legacy task-tracking contract.
5. Bind each stage's result to the applicable intent, requirements, questions,
   comments, workflow revision, policy/mode and input/output fingerprints. Recheck
   these before effects and completion. A new comment is evidence to consider,
   not an implicit rewrite of an approved requirement.
6. Distinguish rules from evidence. Explicit applicable user instructions govern;
   project/global scope and precedence are documented. Relevant memory, skill
   guidance and best practices can supply answers, not fabricated business facts.
   Record conflicts and source versions; model assumptions never become user facts.
7. Project settings persist the default mode, with explicit request/task/group
   overrides. An override does not rewrite the project default. Active runs bind
   effective mode AND authorized scope/stop point. Mode cannot turn capture or
   plan-only intent into execution. Fresh Grilling remains a proposed initial value,
   not a user-selected default. User-level defaults may seed new project settings.
8. Auto uses an explicit delegated-decision receipt tied to exact inputs. Do not
   forge `planApproval.by` or rewrite an old human approval. A change invalidates
   the receipt; Auto may re-evaluate under its existing delegation. `voidra-plan`
   remains planning-only in both modes. Actual unavailable access/human-only
   actions remain Blocked, with no invented successful result.
9. Project and user stores have separate writers and recoverable operations. There
   is no cross-root atomic rename: a reusable-answer promotion needs idempotent
   intent/receipt reconciliation. Global-memory absence must not break clone
   validation; private local state stays uncommitted. Auto cannot self-check the
   user's global-reuse box.
10. Preserve exact writes, source containment, owner identity, private staging,
    durable consumption and commit recovery. No automatic pushes/fetches or new
    release authority. Keep published artifacts and completed phase evidence intact.

Proposed storage (names are design proposals until SD-P01 fixtures settle them):
project `.voidra/workflows/` for revisioned step definitions; additive state on
existing idea/action records; per-action comments/activity records; user
`~/.voidra/` for defaults, scoped rule/memory records and private operation receipts.
Injected disposable homes are mandatory in tests. Host-specific skill directories
remain owned by the coding clients, separate from `~/.voidra/` memory.

## Dependency order and milestones

```mermaid
flowchart LR
  P01["P01 Install, initialize, capture"] --> P02["P02 Idea, plans, mixed answers"]
  P02 --> P03["P03 Scoped rules and memory"]
  P03 --> P04["P04 Skills, implementation, QA, security"]
  P04 --> P05["P05 Auto mode"]
  P05 --> P06["P06 Editable workflows"]
  P06 --> P07["P07 Outside work and recovery"]
  P07 --> P08["P08 Final testing"]
```

Phases are deliberately sequential: schemas, shared writers, runtime and generated
assets overlap. Read-only research and isolated fixture runs may run concurrently,
but one owner writes shared state/generated output. This graph does not authorize
agent delegation. M1 = usable skill-only capture/planning (P02); M2 = full default
workflow in Grilling (P04); M3 = both modes and editable workflows (P06); M4 = final
verified skill-first candidate (P08), without publication.

| Phase | Demonstrable outcome | Needs | Status | Exit / evidence |
| --- | --- | --- | --- | --- |
| [SD-P01](01-standalone-foundation.md) | Install, initialize, capture and inspect work without GUI | — | done (2026-11-20) | [Evidence](../docs/verification/skill-driven-p01.md) |
| [SD-P02](02-ideas-plans-and-questions.md) | Examine ideas, resolve combined answers and plan selected/all intake as a group | P01 | done (2026-11-20) | [Evidence](../docs/verification/skill-driven-p02.md) |
| [SD-P03](03-rules-and-memory.md) | Reuse relevant answers and opt into scoped global knowledge | P02 | in-progress | Precedence, scope and two-root recovery proven. [Current evidence](../docs/verification/skill-driven-p03.md) |
| [SD-P04](04-skills-and-default-workflow.md) | Execute the default workflow or directly requested QA/Security scope | P03 | in-progress | Real feature completes; QA failure routes backward with evidence. [Current evidence](../docs/verification/skill-driven-p04.md) |
| [SD-P05](05-auto-mode.md) | Complete the default workflow unattended under explicit delegation | P04 | in-progress | No routine gate; source-backed decisions and assumptions remain distinct. [Current evidence](../docs/verification/skill-driven-p05.md) |
| [SD-P06](06-editable-workflows.md) | Edit steps, transitions and skill defaults without disrupting active tasks | P05 | in-progress | Custom workflow executes; existing run remains revision-bound. [Current evidence](../docs/verification/skill-driven-p06.md) |
| [SD-P07](07-sync-and-recovery.md) | Reconcile outside work and resume interruptions across clients | P06 | in-progress | No duplicate intake, global rule, event or commit after recovery. [Current evidence](../docs/verification/skill-driven-p07.md) |
| [SD-P08](08-final-verification.md) | Verify the integrated skills-first candidate and standalone regressions | P01–P07 | Standalone gate passed | 427 tests passed. [Live evidence and limits](../docs/verification/skill-driven-p08.md) |

Evidence files are created only after actual phase execution, under
`docs/verification/skill-driven-pXX.md`. Do not create empty evidence pages now.

## Verification strategy

Write behavior tests at public file/API/CLI boundaries before implementation.
Use real temporary files, Git, processes and independently scoped fake homes;
mock only external services, time and randomness. Test source immutability during
Idea/Planning/QA/Security, interrupted writes, owner loss, stale inputs, conflicting
rules, unsupported readers and the mixed-answer/future-intake boundary.

Phase-local commands use the existing pinned workspace. Build only needed packages
and use selected Vitest files without the full coverage gate where appropriate;
do not lower coverage thresholds. Existing commands include
`pnpm --filter voidra build`, `pnpm exec vitest run <files>`,
`make lint`, `make gen`, and `make gen-check`. `<files>` is an explanatory
placeholder, not a runnable phase command; each phase lists its concrete seams.
Proposed test/CLI names are labeled as proposed until implemented.

Use `make skills-test` for the full standalone regression and coverage report
in SD-P08, with scoped type checks, skill lint and `make gen-check`. Combined
workspace coverage thresholds continue to apply to the existing combined suite.
Authenticated agent checks run locally. The phase evidence records the
implementation checks.

Real-agent checks run locally in disposable fixtures using both actual supported
clients, root model/effort/retry policy and inspected CLI permission options. Record
actual model IDs or resolution limits, exact commands, allowed writes, histories,
source evidence and matching bundled-checker version. Scripted fake agents and
goldens do not replace real-client checks. No user is asked to paste commands.

New JavaScript tooling uses Bun where applicable; preserve this repository's pinned
pnpm workspace and existing Makefile. Do not migrate package managers in this plan.

## Risks, open work and review

- Available skills may conflict or be missing. Record selection/provenance and
  preserve resumable failures; never solve this by adding a Voidra allowlist.
- Several stages can agree on a wrong assumption. QA must revisit original intent
  and product-level scenarios rather than merely repeating the generated plan.
- Auto can loop through unsuccessful repairs. Record attempts, detect repeated
  unchanged failures and park a precise Blocked reason instead of inventing success.
- Versioned workflows and scoped memory introduce new compatibility/recovery paths;
  P01 must freeze explicit schemas and migration fixtures before enabling writes.
- Platform availability is unverified beyond the current host. Record unavailable
  checks as blocked and narrow support claims; portable user scope is not proof of
  operating-system support.
- No release target is selected. A development reader identifier must be chosen
  coherently during P01, with generated assets and old-reader fixtures. This is not
  authorization to publish or to silently choose a public release version.
- Amending an answer may affect an already-created future Intake item. The proposed
  default updates/withdraws only an untouched, unconsumed origin-owned item with
  guarded history; independently edited/progressed work stays intact and receives
  an explicit linked amendment/reconciliation notice. Test these cases in P02/P07.

Routine storage/command spellings and bounded retry defaults may be resolved during
implementation with tests. No unanswered product question blocks authoring this
plan. Material changes to D01–D19 require an updated vision and plan before work.

Plan review is a separate read-only pass over requirement coverage, dependencies,
legacy migration, delegated authority, mixed answers, two-root writes, installed
artifacts and test timing. Record its actual result below; do not describe a plan
review as implementation verification.

## Execution log

- 2026-11-20: plan authored from the confirmed discussion and current repository.
- 2026-11-20 clarification: added D16–D19 for persisted project mode, capture-first
  input, grouped intake planning and explicit step entry; phase scope/tests updated.
  This clarification received an inline coverage/consistency review; the earlier
  parallel reviews did not evaluate D16–D19.
- Start instruction on 2026-11-20: “start implementing nonstop until the last phase of testing”.
- Scope clarification on 2026-11-20: continue through standalone testing and
  drop Electron compatibility and verification from this implementation.
- SD-P01 began with capture, adoption, mode and direct-entry behavior tests.
- Planning review: parallel read-only product-assessor and technical-challenger
  reviews completed using the existing discussion reviewers. Incorporated ordinary
  Auto rework before Blocked, late-stage questions, a product-drift counterexample,
  rebuilt-desktop mutation/Undo refusal and amended future-intake semantics. These
  reviews assess the plan, not implemented behavior or customer demand.
- Planning checks: local Markdown links/anchors, eight phase files, D01–D19 coverage,
  `awaiting-start`/`not-started` states, CLAUDE pointer and diff whitespace reviewed.
  The matching bundled checker reports this repository's `.voidra/` valid.
  Application tests and real-client execution were not run for this documentation-
  only task; their actual gates remain in the implementation phases.
- SD-P01 completed. SD-P02 grouped planning and combined replies passed focused and live two-client checks. Shared runtime and final compatibility checks are in progress.
- SD-P08 standalone gate passed 427 tests across 73 files. Both final copied
  bundles passed offline routing and reader checks. The live evidence records
  the sandbox limit on Codex nested Git recovery.
