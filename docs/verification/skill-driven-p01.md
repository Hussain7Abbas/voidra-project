# SD-P01 standalone foundation verification

[Plan](../../plan-skill-driven-workflow/01-standalone-foundation.md)

The development bundle copies and validates installed skill payloads independently
of the desktop. The skill CLI initializes without a package manifest or Git,
captures rough input in Intake, and stores project mode and activity. Explicit
adoption raises the reader minimum to 1.3.0 and preserves existing records.

- The focused package, writer, CLI, offline checker and installer run passed
  58 tests across six files. The standalone installer test used actual copied
  artifacts, rejected a changed bundle and linked destination, and retained an
  edited skill on uninstall.
- The previous 1.2.0 bundled checker from source 98a49cc refused a new fixture
  with the required-reader diagnostic. The matching checker accepted it.
- Codex `gpt-6-luna` and Claude Code `claude-haiku-4-5`, both with low effort,
  used the copied standalone helpers to initialize an Auto project and record
  one unqualified request. Both results were independently checked as idle Intake,
  and both bundled checkers accepted the files. Neither fixture needed a package
  manifest. The Codex fixture used a disposable Git worktree. The Claude fixture
  remained outside Git.

The Codex invocation used `codex -a never exec --cd <fixture> --ephemeral
--ignore-user-config --ignore-rules -m gpt-6-luna --sandbox workspace-write
--add-dir <fixture-parent> -c 'model_reasoning_effort="low"'
-c 'sandbox_workspace_write.exclude_tmpdir_env_var=true'
-c 'sandbox_workspace_write.exclude_slash_tmp=true' --json`.
Claude used `claude -p --model claude-haiku-4-5 --effort low
--permission-mode dontAsk --tools Bash,Read --allowedTools Bash,Read
--setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}'
--no-session-persistence --output-format json` inside a macOS process write
sandbox. The allowed and denied write probes passed before execution.

## Installation follow-up on 2026-11-21

The previous `skill setup` wrote escaped newline text in agent pointers.
Twelve targeted initialization and installer tests passed after correcting
newlines, CRLF import detection, and repair of the earlier generated pointer.
The rebuilt bundle's six verified skills installed for each client. The installed
helpers then initialized an existing codebase, adopted a separate existing
Voidra fixture at its exact preview revision, retained original instruction and
source text, and passed validation. Repeating setup produced no instruction
writes. Plain capture stayed in Intake and explicit QA routed to QA.
