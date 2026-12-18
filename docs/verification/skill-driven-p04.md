# SD-P04 standalone stage verification

[Plan](../../plan-skill-driven-workflow/04-skills-and-default-workflow.md)

Copied standalone skills completed a real receipt-total task in both clients.
The resulting task records contain separate Idea, Implementation, QA and
Security evidence. Installed checkers accepted both projects. The test prompts
limited source writes to one fixture file and confined stage execution to local
behavior checks and defensive source review. Git effects were excluded from
those two live fixtures.

Codex used `gpt-6-luna` at low effort with workspace-write. Claude Code used
`claude-haiku-4-5` at low effort first. Haiku parked the task at Planning, so
the required default-model retry used the same restricted tools and process
sandbox. The retry completed. Its reported models included
`claude-sonnet-5` and `claude-haiku-4-5-20251001`. Model presence is reported
by the client; individual stage attribution is unavailable.

The later focused tests passed direct QA entry, mutation rejection in read-only
stages, late questions, QA rework and stale QA evidence rejection. Separate Git
fixtures passed selected-path commits with unrelated staging preserved. These
checks do not establish the complete real-client failure and rerouting matrix.
