---
name: voidra-go
description: Run queued Voidra actions through Discovery, planning,
  implementation and verification in a local Git repository. Leave questions,
  exact plans, Research findings or committed results for human decisions.
license: AGPL-3.0-or-later
metadata:
  version: "1.3.0"
  format-version: "1"
---

When the user requests skills-first setup, or `.voidra/voidra.json` contains
`skillWorkflow`, follow the [standalone procedure](references/skill-workflow.md)
before using legacy queue instructions. Run `task` commands through
`scripts/voidra.mjs` and `skill` commands through `scripts/runtime.mjs`.

Read the repository instructions, project profile, glossary, action, earlier runs and rejection feedback. Use the [runtime procedure](references/runtime.md) and [format reference](references/format.md). This skill works without the app.

Use the bundled runtime for planning writes, ownership and commits. Discovery/Plan preserves absent Git; approved Bootstrap Go initializes Git after durable consumption. Select the actual worktree root for existing repositories. Never hand-edit locks, checkpoints or journals, clear another owner, approve your own plans or manually accept results, amend, tag or push. Persisted consumption precedes work. Heartbeat and check ownership before writes; lost ownership means stop.

1. For explicit recovery, use the runtime's recovery procedure, validate and stop. Otherwise `start` with your agent name. Null means no queued action is currently eligible (the queue may contain blocked or gated requests). Preserve waiting requests; never clear them or requeue consumed work implicitly. A phase other than `started` is already stopped; summarize its gate and continue to the next queued action.
2. Read the returned action and `taskRunKind`. For `quality`, use the [QA/security procedure](references/quality.md); do not implement or manually accept the task. For `planning`, dispatch the template architecture procedure regardless of action type, cover edge cases with a saved question frontier, and publish questions/plans/slices through `planning`. Answered questions requeue planning; exact plan approval moves gated work into idle TODO. Ungated task types still require the question loop and written plan. Stop at its gate. Otherwise: For Feature, Bug, Improvement/refactor or Profile change in Discovery or Plan, read [Discovery](references/discovery.md) and [Plan](references/plan.md), and dispatch the project's template architecture skill. Publish its proposal through this run's `planning` command, then stop this action at questions, approval or slices. Never fabricate answers. Resolve only explicit agent-decides choices through `choices`, with reasons.
3. For Release, use [local releases](references/release.md): Plan proposes and stops at Review; accepted Review allows the guarded version/changelog commit and local tag. Never tag yourself.
4. For Research, use [Research](references/research.md); publish findings and proposed ideas without code or commits. For a human-only step, use `human` to create instructions and a checklist that blocks this action, then stop it.
5. For Implement or Verify, follow [implementation and review](references/implementation.md). Before editing each batch, `guard` the exact paths. A changed plan, consumed record or overlapping user edit stops work. Fix checks and both reviews before preparing the report.
6. `prepare`, validate, `commit` using the project's message style, validate, and `finalize`, validate. Leave implementation results at Review; workflow tasks queue a separate read-only QA/security run, which alone may automatically complete them. Release finishes at Released. Commit trailers identify the action and run; interrupted commits reconcile instead of repeating.
7. Continue eligible requests in order. In versioned ordered-intent projects, the runtime selects the first eligible request in the Actions sequence, skipping blocked/gated entries without consuming them. Legacy queues keep strict first-entry behavior. If work fails, use `fail` with the reason and validate; do not claim completion or invent a passing check.

Validate after each completed file write or grouped operation with `node <skill-folder>/scripts/voidra.mjs check .`. An unrelated stale gate may remain; stop for structural errors or a stale gate belonging to this action. Report actual checks, changed paths, commits and gates. Legacy results at Review wait for a human decision; workflow results wait for QA/security. Call work Done only after a passing `quality` result. The user's instructions take precedence over the skill.

Validation uses the matching [bundled checker](scripts/voidra.mjs), which also supports `version` and operation `recover`. It works offline. A legacy generated `npx voidra@<this skill’s version> check` pointer names the same checker; use the bundled copy without changing project instructions. Preserve additional project checks. Do not install or downgrade a registry validator to bypass a check.

For a project whose `.voidra/voidra.json` declares `skillWorkflow`, use the
bundled `scripts/voidra.mjs task` commands instead of the legacy queue.
New work without explicit execution scope goes to `task capture "<original request>"`.
Preserve the original text. Resume known work from its saved `.voidra/` record.
`task show <id>` returns the full task and its revision. `task brief <id>` is
available for a compact summary. `task list` finds work and
`task comment <id> --text "<comment>"` records comments. Use `--intent plan` for
planning and `--intent step --step qa` or `--step security` for a targeted review.
Mode does not broaden execution scope. An intake capture alone starts no stages.

For a grouped planning request, use the current `task list` revision and
`task group --input '<JSON>'` with `revision`, `members` (IDs, displayed intake
numbers, or `"all"`) and optional `capture`. For an existing intake item enter
Planning with `task plan <id> --revision <item revision>`. Read the exact saved
plan before a decision and stop if approval is stale. Ask only unresolved, necessary questions with
`task questions <id> --revision <revision> --input '<array>'` using fields
`text`, `why`, `options` and `selection` (one, many, text). Record a reply with
`task answer <id> --question <question id> --revision <revision> --input '<JSON>'`
using `selections`, optional `text`, original response as `raw`, `future` (objects with `text`) and optional
explicit `reuseGlobally`. Save the plan with `task save-plan <id>` and the same
revision/input flags. Plans contain `requirements`, `approach`, `acceptance`
and, for a group, ordered `members` with `id`, `acceptance` and `dependsOn`.
A Planning-only request stops after saving the plan.

Use the [standalone workflow procedure](references/skill-workflow.md) for stage
ownership, installed skill discovery, mode decisions, memory and workflow settings.
