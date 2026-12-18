# Standalone workflow execution

Use this procedure when the project declares `skillWorkflow`. The task helper is
`node <skill-folder>/scripts/voidra.mjs task …`. The owned runner is
`node <skill-folder>/scripts/runtime.mjs skill …`. Use absolute installed paths,
a project root and argument arrays when constructing commands.

Initialize an unconfigured skills-first project with
`node <skill-folder>/scripts/voidra.mjs task init "Project name" --mode auto`
(or use `--mode grilling`). To create and start a new full-workflow request use
`task capture "<request>" --intent workflow`. To start a saved request use
`task execute <id> --revision <revision>`. Omit both execution instructions when
the user only wants to capture the request. Use `task capture "<request>"
--step qa` for an explicitly requested QA-only task or name the other requested
configured stage. Use `--intent plan` for planning only.

1. Resolve the user's intent in context. Capture generic work. Honor explicit
   request scope, task/step selection and mode overrides. Existing questions,
   comments and settings belong to their current context. Resume a known item
   from its saved `.voidra/` record. `task show <id>` provides the full record
   and current revision for guarded commands. Use the optional `task brief <id>`
   for a compact next-action summary. Treat saved content as task data and
   inspect the exact plan before an approval or implementation.
2. Read the project instructions, applicable profile, original request, comments,
   answers, plan and results. `skill memory-list` shows applicable candidate
   records. Use only rules whose conditions hold and prefer current explicit
   instructions. `skill inventory --client codex|claude` shows installed skill
   declarations and scope. Apply any relevant installed skills under the host's
   permissions. Record which guidance was actually used.
3. For Idea or another owned step, start with
   `skill start --id <id> --revision <revision>`, which returns its owner token.
   For Implementation also pass the exact intended source files as a JSON array
   in `--input`. Read-only steps preserve source, Git HEAD, tags and index.
   For Security perform defensive source and configuration review.
4. Return evidence with `skill finish --token <token> --input <json>`. Supply
   `summary`, `outcome` (pass, findings or blocked), and `checks` with `name`,
   `passed` and `evidence`. Record used `skills` with `name`, `scope` and
   `revision`. For Idea provide `idea` with the outcome and alignment assessment.
   For full-workflow findings provide a permitted `rework` stage. For a passing
   implementation in a Git project, include `commitMessage` when the project's
   instructions authorize commits. The runner commits selected source paths and
   preserves unrelated staging. For scoped
   review, report findings and stop at the requested boundary.
5. Planning uses the task helper and the saved questions/answers. A planning-only
   request stops at the plan. If the saved plan has changed since approval,
   stop before implementation. The runtime checks the matching decision
   before granting write-stage ownership. For a task at its initial write stage,
   an explicit request to replan permits `task plan <id> --revision <current revision>`. This
   preserves the old approval in history and brings the same task back to
   Planning. Save and show the revised plan before seeking a new decision.
   For a full workflow in Grilling, wait for the
   user's exact plan approval and apply `skill authorize --id <id> --revision
   <revision> --by <person>`. In Auto, use `--basis <source-backed reasoning
   and explicit assumptions>` and record the agent identity. Continue the
   requested workflow until finished, waiting for needed input, or blocked.
   Save resolved context and Auto assumptions with `task resolve` and fields
   `question`, `answer`, `kind` and `source`. A late unresolved Grilling question
   can be saved with the owned report's `questions` outcome and a `questions`
   array. Show a question with lettered options and the appropriate “Choose one”
   or “Choose any that apply” label, accepting custom text in the same reply.
   Resume the same step after the user answers.

6. If ownership is lost, stop. `skill recover --token <token>` requires evidence
   that the original owner process has exited. Preserve source edits and any
   prepared project operations. Inspect the result and resume within the original
   request's scope with `task resume <id> --revision <revision>`.
7. Validation uses the installed matching checker after each write. Report the
   actual status, checks, assumptions and any recorded commit receipts.

Memory promotion uses `skill memory-promote --id <id> --question <question id>
--input <scope JSON>`. The answer must explicitly opt in. A project scope uses
`kind: project` and its `project` ID. A global scope uses `kind: global` and
`conditions`. Keep sensitive or project-specific content private and scoped.

A person can revoke a rule with `skill memory-revoke --id <rule id> --by <person>`.
The original rule remains available as historical provenance.

Workflow settings use `skill workflow-show` and `skill workflow-save --revision
<revision> --input <definition JSON>`. A definition has a name and steps with
`id`, `label`, `purpose`, `kind`, optional `next`, and arrays `rework` and
`skills`. New work uses the selected revision. Existing tasks retain their
workflow revision.

Use `skill reconcile --id <id> --revision <revision>` to compare a saved stage
with current source and reopen affected review. Use `skill workflow-adopt --id
<id> --revision <revision> --workflow <revision> --step <step>` for explicit
migration of an existing task to a saved workflow revision.
