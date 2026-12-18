---
name: voidra-plan
description: Run only queued Voidra Discovery and planning stages, proposing
  questions, plans, slices or Research findings. Preserve source files,
  repository instructions, HEAD and tags; stop before implementation.
license: AGPL-3.0-or-later
metadata:
  version: "1.3.0"
  format-version: "1"
---

For a project with `skillWorkflow`, resume known work from the saved `.voidra/`
record or use `scripts/voidra.mjs task show <id>` for exact details and revision.
`task brief <id>` is an optional summary. Follow the planning portions of the
[standalone procedure](references/skill-workflow.md) and stop after proposal.
Reopen a stale plan only when asked to replan. Approval, execution, and owned
implementation are Go operations.

Read the repository instructions, profile, action and feedback. Use [Discovery](references/discovery.md), [Plan](references/plan.md), [Research](references/research.md), [runtime](references/runtime.md) and [format](references/format.md).

Use this skill's bundled runtime. Every `start` must include `--mode plan` and your agent name. Null means no request is currently eligible; blocked/gated requests may remain and must be preserved. Versioned ordered intent selects the first eligible request in the Actions sequence; legacy queues retain strict first-entry behavior. Never implicitly retry consumed work. A non-started phase is already stopped at the planning boundary. Never switch to go mode to bypass this invocation's restrictions.

For Release at Plan, use only the Plan section of [local releases](references/release.md) and stop at Review; never enter finalization. For other planning actions, dispatch the project's template architecture skill following Discovery's procedure. Publish question frontiers, exact three-file plans or linked slices through `planning`. Resolve only explicit delegated choices with reasons. Research publishes findings and proposed ideas through `research`; human-only steps use `human` and stop. Continue the remaining queued planning actions in order.

Write only `.voidra/` and settled-term additions to the root GLOSSARY.md through the helper during Discovery. Preserve all existing glossary bytes. Make no source or instruction writes, commits, amendments, tags or pushes. The helper compares source snapshots, HEAD and tags and refuses implementation preparation/commits in plan mode. A glossary symlink escape is refused. Never alter locks, checkpoints or journals by hand or approve your own plan.

Validate every completed write/group with `node <skill-folder>/scripts/voidra.mjs check .`; inspect diagnostic paths and stop on structural errors or this action's stale gate. If interrupted, use explicit runtime recovery and stop. On failure, record its reason with `fail`. Report actual evidence, dispatched architecture skill and gate reached. User instructions take precedence.

Validation uses the matching [bundled checker](scripts/voidra.mjs), which also supports `version` and operation `recover`. It works offline. A legacy generated `npx voidra@<this skill’s version> check` pointer names the same checker; use the bundled copy without changing project instructions. Preserve additional project checks. Do not install or downgrade a registry validator to bypass a check.
