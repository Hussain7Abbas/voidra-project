# SD-P04 — Execute with installed skills through QA and Security

[Tracker](main.md) · Needs: SD-P03 · Status: `in-progress`

## Objective and context

Complete one real feature through the default workflow in Grilling mode without
opening the GUI. Existing runtime implementations and combined read-only quality
runs are the foundation. New QA and Security are distinct owned steps, and skills
are selected by the executing agent without a Voidra allowlist.

## Requirements and exclusions

Cover D03, D05, D09–D11 and explicit QA/Security entry under D19. Keep original product intent available throughout execution,
with enough handoff evidence to detect “correct task, wrong product.” Auto and
user editing of the workflow arrive later. Do not create an agent marketplace or
install missing skills automatically.

## Owned components and proposed changes

- Existing: package workflow/lifecycle/queue/quality/run schemas and helpers;
  `tools/run-engine/src/{run,runtime,skills,process,git,submodules}.ts`.
- Existing authored procedures: `skills/voidra-go/references/{runtime,implementation,quality,discovery,plan}.md`,
  Go/Plan metadata and general architecture guidance; generated copies via tools.
- Proposed: installed-skill inventory adapter, stage-handoff/result helpers and
  separate QA/Security procedures/reports. Keep client paths in adapter configuration.

## Stories and concrete tasks

1. **SD-P04-01: Discover and use relevant skills (5 points; needs P03).** Inventory
   declared project and user skill roots supported by the actual clients; inspect
   current official/client-local directory conventions before freezing them. Report
   duplicate names and source scope/revision; honor host invocation semantics and
   deliberate project overrides. Avoid unrelated OS crawling. Step defaults express
   preferred skills; the agent can use any additional installed skill it needs.
   There is no Voidra skill-selection approval or mandatory catalog membership.
   Record the selected skill paths/revisions and relevant purpose, distinguishing
   discovery from actual use. Missing/conflicting skills yield a clear fallback
   or blocker, never a fake successful invocation. Built-in stage guidance supplies
   a usable baseline when specialist skills are absent.
2. **SD-P04-02: Implement from a durable handoff (5 points; needs 01).** Bind the
   source outcome, current requirements/plan, answered questions, applicable comments,
   context fingerprint, workflow revision and effective mode at stage entry. Perform
   guarded exact-path changes and existing project checks; preserve user edits and
   root/submodule commit recovery. Preserve Research/no-code and human-checklist
   restrictions. Finalization records implementation evidence and schedules QA;
   it does not infer completion from a commit or narrative success.
3. **SD-P04-03: Review and route with evidence (5 points; needs 02).** Split the new
   workflow's owned QA and Security results. QA checks original intent/business
   behavior, implementation, acceptance and edge cases. Security checks relevant
   vulnerabilities/assumptions; non-applicable checks need a concrete reason.
   Both steps are source/HEAD/tag read-only and may use relevant installed skills.
   Passing QA schedules Security; only all required current evidence completes.
   Findings name the proper earlier step and carry context. Implementation defects
   return to Implementation; missing technical/product decisions return to Planning/
   Idea, with needs-user-input only when actually unresolved. Rework invalidates
   affected later evidence and reruns it; history remains visible.
4. **SD-P04-04: Enter QA or Security directly (5 points; needs 01–03).** Honor
   explicit “test checkout” and “security test checkout” intent against an existing
   code/configuration baseline. A scoped examination task need not have a prior
   Voidra plan, implementation commit or QA result. Bind the requested examination,
   source snapshot and applicable rules instead; record prior steps as unrequested,
   not fictitiously passed. Execute only the requested scope and return the report.
   Findings can create linked Intake items or questions, but do not authorize source
   fixes or unrelated progression. Distinguish “requested examination completed
   with findings” from “implementation passed QA/security”: the former does not
   complete or certify any underlying feature task. Interrupted/unperformed checks
   are not completed examinations. Explicit broader execution may subsequently
   authorize corrections under the normal workflow, preserving the report.

## Observable acceptance criteria

- A project with several programming/design skills uses the relevant set without
  approval cards or a Voidra whitelist, while respecting actual user/host rules.
- Both clients execute the same installed workflow contract and preserve task
  identity, intent and decisions across stage boundaries.
- A business-level counterexample missed by implementation tests can fail QA and
  route correctly. A security finding can return implementation even after QA passed.
- QA/Security cannot modify code, commit, reuse stale proof or complete a full
  implementation workflow with failed/empty checks. A mutation invalidates the
  relevant evidence before completion. Review-only reports retain their findings
  verdict and never claim that an underlying implementation passed.
- The complete feature reaches Completed with linked result, checks, actor/time,
  skill provenance and transitions; no app launch is needed.
- A direct QA/Security request produces its bounded report without compulsory
  Idea/Planning/Implementation. The source stays unchanged, findings remain visible
  and no underlying task is falsely marked complete or secure.

## Phase-only verification

Extend `packages/voidra/tests/{task-workflow,lifecycle,queue,schemas}.test.ts` and
`tools/run-engine/tests/{task-quality,guards,run,meta-repo,lifecycles}.test.ts`.
Add proposed `skill-discovery.test.ts` and `stage-handoff.test.ts`. Exercise missing/
duplicate skills, unrelated installed skills, outside edits, stale approvals,
distinct QA/security proof, rejected completion and backward routing. Run selected
tests after the package build, then changed lint/generator checks.
Include proposed `direct-stage.test.ts` cases for source-baseline review without
prior Voidra implementation, scoped completion-with-findings, unsupported target
capture, missing information and no silent fix authority.

Run both real clients locally against installed copies: one implementation requiring
multiple skills, one QA rejection, one security rejection and successful correction.
Inspect actual source/Git history, original-intent checks and evidence; scripted
labels or golden reports cannot establish that skills were actually followed.

## Failure, recovery and rollback

Persist stage consumption before effects. Owner loss, changed handoff or conflicting
skill instructions stop that run without clearing another owner. Reconcile exact
commit receipts before retry; retain initialized/nested submodule protections.
Disabling new workflow execution leaves opted-in data readable by its reader;
never reinterpret new completed tasks as legacy approved work.

## Documentation and hand-off

Update run architecture, workflow/action/run formats, stage procedures, generated
references and affected AGENTS rules. Record actual evidence at
`docs/verification/skill-driven-p04.md`. M2 requires the full default Grilling
workflow using genuine installed skills, including failed-review recovery.

## Execution log

`in-progress` on 2026-11-20. Stage ownership, actual installed skill inventory, explicit QA/Security entry and routed review evidence are implemented. The Codex fixture completed the default workflow. The two-client matrix and owned Git commit integration remain open.
