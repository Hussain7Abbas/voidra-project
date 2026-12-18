# SD-P06 workflow revision verification

[Plan](../../plan-skill-driven-workflow/06-editable-workflows.md)

The focused tests passed exact settings comparison and explicit workflow
revision selection. An intake task created before the edit retained its
original definition. A new task used the edited definition and a stale
settings write refused the operation.

Codex (`gpt-6-luna`, low effort) and Claude Code (`claude-haiku-4-5`,
low effort) completed a read-only custom Design stage using copied,
installed helpers. The canonical results recorded the custom stage and its
findings. The installed checkers accepted both disposable projects.

Both clients also executed a short workflow with Intake, a write-capable
Proofread stage and Completed. Codex used Auto and Claude used Grilling.
Each fixture finished exactly one passing Proofread step, changed `label.txt`
from `draft` to `final`, preserved the unrelated `keep.txt`, and validated.
Neither fixture contained a Git repository or a Planning stage. Independent
checks confirmed that the work records had no synthetic plan.

The installed helper also refused a stale per-task adoption revision. A
subsequent exact adoption changed the pinned workflow while preserving the
existing item ID, original request and validation status.
