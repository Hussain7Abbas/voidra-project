# CLI contract

[Format index](Intro.md) · [Documentation index](../intro.md)

**Location:** `voidra` executable

`check [project] [--json]` inspects without writes; `version`; `plan <action-id> [--project folder] [--json]`; `migrate [project] [--dry-run] [--json]`; `id <prefix>`; `apply <manifest.json> [--project folder] [--glossary] [--json]`; `recover <op-id> [--project folder] [--rollback] [--glossary] [--json]`; `approve <action-id> --by <actor> --revision <fingerprint> [--project folder] [--json]`. Exit 0 means success, 1 means validation/I/O/operation conflict, 2 means usage error. Manifest changes use project-relative paths, expectedHash (null for a new file) and content (null for deletion); an optional op ID enables retries. Default writes are restricted to .voidra; --glossary allows only root GLOSSARY.md additionally. Approval uses the displayed revision and validates all plan files. CLI helpers call the same package functions as app clients.

## Example

Read the project and the revision before approving its current plan:

```sh
npx voidra@1.0.0 check ./project --json
npx voidra@1.0.0 plan act-000000 --project ./project --json
npx voidra@1.0.0 approve act-000000 --project ./project --by "You" --revision "<revision returned by plan>"
```

An `apply` manifest creates a new glossary only when the caller also passes `--glossary`:

```json
{
  "id": "op-000000",
  "changes": [
    { "path": "GLOSSARY.md", "expectedHash": null, "content": "# Glossary\n" }
  ]
}
```

Pass the returned operation ID to `recover` after interruption. `--rollback` requests the recorded before state. A completed receipt is returned on a repeated matching recovery; a rollback cannot be replayed as a commit. `apply` refuses a prepared or rolled-back operation ID. `--help` and `help` list the commands. Their header and usage-error help identify the installed package version, matching `version`. `check` paths in diagnostics are relative to the selected project.

The 1.1.0 candidate adds explicit task-tracking migration. With that reader installed, `voidra migrate ./project --tasks --dry-run --json` returns the current package, assignments, changed paths and exact preview `revision`. Applying requires `voidra migrate ./project --tasks --revision <returned-revision>`; a changed package/task/metadata preview is refused. The existing prototype migration remains unchanged when `--tasks` is absent. These operations write planning data only and create no Git commit or tag.

The standalone `task` family supports `init`, `preview`, `adopt`, `mode`,
`capture`, `list`, `brief`, `show` and `comment`. Run the installed skill's
`scripts/voidra.mjs --help` for argument syntax. Use the list revision when
selecting intake items by number.

Resume from the task's saved `.voidra/` record directly, or use `task show <id>`
for the full record and revision. The optional
`task brief <id> [--project <dir>] [--json]` gives a compact, read-only view
of one skills-first task. It shows the task revision, current stage,
effective mode, requested scope, approval state and next action. The text and
JSON responses fit within 2 KiB of UTF-8. Long display fields and reference
lists are shortened. Use `task show <id>` for the complete task and exact
plan. An active owner or interrupted planning write requires waiting or explicit
recovery. All writes still recheck their expected revision and guards.

`task capture "<request>"` creates an Intake item. Add `--intent plan` for a
planning-only request or `--step qa` or `--step security` for a scoped review.
Other configured stages can also be named with `--step`.

Use `task group --input <JSON>` with the list's `revision` and `members`.
The member field accepts intake numbers, IDs, or `"all"`. Optional `capture`
adds a new item before planning. Pass a UUID as `request` to retry the same
logical group request after interruption. A saved group keeps stable member
identities even as new items arrive.

`task plan`, `questions`, `answer`, `save-plan`, `resolve`, and `execute`
use the displayed item revision. Questions accept choices and text in the same
answer. Future requests are separate linked intake items. An execution request
can advance a previously parked task or group. See the installed workflow guide
for the owned stage commands.

With explicit replanning intent, `task plan <id> --revision <current revision>`
can also reopen a stale-approved full-workflow task at its first write stage
before implementation or a retry. It preserves the previous receipt in
`approvalHistory`, keeps the current plan as a draft, and requires `save-plan`
and a fresh `skill authorize` decision for the revised plan. The original
task, requested intent, mode and pinned workflow stay in scope.
