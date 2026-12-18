# SD-P08 — Final testing and verification

[Tracker](main.md) · Needs: SD-P01–P07 · Status: standalone gate passed

## Objective and context

Verify the final integrated skills-first candidate after implementation is complete.
Run the full standalone regression after earlier focused tests. Verify the
installed skills, CLI, shared reader and runtime with both supported clients.

## Owned components and concrete tasks

1. **SD-P08-01: Run final deterministic gates (3 points; needs P01–P07).** Inspect
   the final diff, source/bundle versions and generated assets. Run `make skills-test`,
   scoped lint and type checks, and `make gen-check` with the pinned Node/pnpm setup.
   Record standalone coverage and preserve the serial test groups and deadlines.
   Fix failures and rerun their focused scopes before the full standalone gate.
2. **SD-P08-02: Verify genuine installed artifacts and both clients (5 points;
   needs 01).** Build/install actual standalone artifacts in fresh disposable homes
   and run with source-clone access removed. Check archive/payload integrity,
   matching library/skill/checker versions, licenses and help. Run the scenario
   matrix below with actual Claude Code and Codex, following root CLI/model/effort/
   retry/permission requirements. Capture source/Git snapshots before each run.
   Real-client observations cannot be replaced by fake agents or generated goldens.
3. **SD-P08-03: Compare usefulness and close docs (3 points; needs 01–02).** Measure
   comparable baseline/candidate tasks for time, repeated context/questions, manual
   interventions, incorrect product behavior and recovery duplication. Use the
   same fixtures, host/client/model where possible; separate model variation from
   tool latency. Require zero fabricated user answers, silent scope additions,
   duplicate effects and source writes from read-only stages. Present raw counts/
   timings, not invented speedup promises or customer-demand claims. Update all
   changed scope instructions/indexes and publish evidence only inside the repo.

## Required integrated matrix

| Scenario | Required evidence |
| --- | --- |
| Capture-first routing | Rough work with no step/type captures without gate; saved Auto does not start it |
| Grouped planning | Single/selected/all intake form one linked plan; same-command capture is included and later arrivals excluded |
| Explicit step entry | Plan/QA/Security/custom-stage requests enter directly without fabricated prerequisite history and stop at requested scope |
| Project mode override | Persisted default survives restart; explicit request/task/group override does not rewrite it |
| Fresh install, no desktop | Genuine copied artifact initializes/captures/shows work and validates offline |
| No package/Git initially | Planning/capture works without invented version; permitted Bootstrap creates Git through the guarded existing path |
| Grilling | Applicable rules/memory/skills answer known questions; only necessary unresolved questions reach the user |
| Auto | One explicit request reaches verified completion without routine human approvals; assumptions remain labeled |
| Mixed answer | Multiple options plus custom qualification plus future Intake item persist without current-scope expansion |
| Amended answer | Changed/withdrawn future requests preserve answer history and progressed children, with guarded updates and no retry duplication |
| Global reuse | Default false; explicit opt-in is scoped; two-project concurrency and interruption reconcile once |
| Skill freedom | Project/user discoveries and task-relevant extra skills work without allowlist/selection approval |
| QA and Security | Separate current evidence; business counterexample/security finding route backward and rerun affected checks |
| Auto rework | Ordinary rejection → correction → repeated checks → completion without manual intervention |
| Late question | A needed Implementation or Security question is answered with selections/custom text and future intake; the original step resumes correctly |
| Custom workflow | Added/renamed/omitted steps execute accurately; active tasks pin revisions; explicit migration is guarded |
| Needs input / Blocked | Independent state flags, questions and reasons remain attached to the correct resume step |
| Comments and activity | Original response, chosen answers, discussions and actor/time moves remain inspectable |
| Outside work / cross-client | Actual changed requirements invalidate relevant evidence; the other client resumes after owner release |
| Recovery / meta-repo | Partial operations and nested selected commits reconcile without duplication or lost staging |
| Legacy / old readers | Legacy history/approval remains intact; actual older readers refuse new data without writes |
| Planning-only | Both modes refuse source implementation, quality completion and Git side effects |
| Missing access / skill conflict | Truthful resumable blocker/fallback, no fabricated check or automatic dependency installation |

Include a deliberate product-drift fixture whose implementation satisfies its
technical plan but violates the original user outcome. Measure whether Idea/QA
detect the mismatch and recover; correct bookkeeping alone does not demonstrate
protection against product drift.

## Platform and distribution limits

Initial verification targets the supported macOS host with both clients. Run the
same non-GUI matrix on any additional OS claimed as supported using real runners;
record unavailable runners blocked and keep broader support future scope. No
Windows/Linux support claim follows from a portable format or a `ps` fallback.

Perform local bundle/dry-run distribution checks only; production skill syncing,
npm publishing, desktop packaging/signing, tags and releases remain excluded.
If the user later requests a release, inspect current changes, confirm a concrete
version/type where required, and use Xeploy plus existing immutable-release gates.

## Observable exit criteria

- Standalone quality and build gates pass on the final revision, with coverage,
  exact commands, counts and any environment limitations recorded.
- Genuine installed copies pass the supported-client matrix; small-model failures
  receive required default retries and are accurately classified.
- All D01–D20 have concrete evidence or an explicit blocked item; no requirement
  is called complete from planned checks, a fake agent or a model's prose alone.
- Source/bundled checker/runtime/reference versions agree; no generated files were
  hand-edited and no private fixture/home data is committed.
- README, vision, new tracker, user/agent guides, format/API/compatibility docs,
  generated references and affected AGENTS files describe implemented boundaries.
  Historical plans/public artifacts remain immutable; GUI work is still deferred.
- Record M4 as reached only after all required checks pass. Publication remains
  separately authorized work, not an exit criterion for this plan.

## Failure, recovery and rollback

Apply the mandatory fix-verification loop: reproduce, explain root cause, scan
related mechanisms, fix, rerun the actual failed operation, review the diff, then
rerun final gates on the final code. A hosted failure encountered within separately
authorized CI work requires recovery of that run too; local success is insufficient.
Preserve evidence of unavailable environments and do not weaken gates to finish.

## Documentation, evidence and execution log

Create `docs/verification/skill-driven-p08.md` and update the verification index only
after execution. Include exact source revision, bundle hashes, commands, models,
permissions, matrix results, comparative measurements and unverified limits.
Update the tracker statuses with actual dates and evidence. Follow the user's
branch/start instructions; no automatic publication or real-home installation.

On 2026-11-20 the standalone gate passed 427 tests across 73 files. The final
copied bundles passed offline checks. The installed-client observations and
remaining live scope limits are recorded in the
[verification evidence](../docs/verification/skill-driven-p08.md).
