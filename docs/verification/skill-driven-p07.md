# SD-P07 recovery verification

[Plan](../../plan-skill-driven-workflow/07-sync-and-recovery.md)

The focused suite exercised a dead-owner recovery, linked intake retry and
reconciliation: a changed worktree invalidated current QA evidence before
Security, while original reports remained visible. Recovery preserved a
source edit in an interrupted fixture.

The Git tests covered an interrupted commit receipt, repeated recovery without
a duplicate commit, selected paths with unrelated staging, and a detached
nested submodule whose commit was written before its receipt. The recovered
chain recorded both parent gitlinks. The file and Git cases used disposable
repositories and real processes.

Codex `gpt-6-luna` at low effort opened a direct QA stage through the copied
bundle and exited without finishing it. A process check confirmed that the
recorded owner PID was gone. The fixture changed its customer-label requirement
from `receipt-7` to `order-7` while retaining the implementation's old output.
Claude Code `claude-haiku-4-5` at low effort recovered that lock, resumed the
same task and ran a local Node comparison. The task completed with one failed
QA check and its original QA-only stopping point. Independent checks confirmed
unchanged source bytes, unchanged Git HEAD and no remaining stage lock. Both
clients used an isolated write scope. Claude's first attempt could read the
fixture but could not run Bash in its default temporary directory. The rerun
used `CLAUDE_CODE_TMPDIR` within the fixture and passed.

In a second installed fixture, Claude saved the supplied two-option answer,
custom qualification and linked future Intake item for a late QA question.
Codex picked up that QA task, used the saved answer and passed its two local
checks. The matching checker passed, source hashes matched, global reuse stayed
off, and exactly one future item remained idle in Intake.

For the nested case, the fixture stopped the finish process in a post-commit
hook on a detached inner submodule. Claude recovered the installed runtime's
pending intent. The two parent gitlinks and the original child commit were
recorded once, with the unrelated staged patch preserved byte for byte. Codex's
workspace sandbox denied an index lock under `.git`. Its isolated external
sandbox also denied startup, leaving Codex's receipt pending in that fixture.
