# SD-P03 scoped memory verification

[Plan](../../plan-skill-driven-workflow/03-rules-and-memory.md)

The standalone rule store keeps project identity, scope conditions and source
decision references. Reusable answers require an explicit opt-in. The project
answer survives independently of user rules. A repeat promotion resolves to the
same rule ID and uses atomic creation to preserve the first copy.

The focused runtime test used a disposable home and passed the explicit opt-in,
project isolation and concurrent promotion cases. Candidate lookup places
project-scoped context first. Applicable user and project instructions remain
authoritative. Resolution records distinguish rules, memory, skill guidance,
best practices and assumptions.

Both clients used the scoped rule lookup from a disposable home. For a project
with an applicable rule, the canonical task recorded a `memory` resolution and
continued with no open question. In the unrelated project, the question about
the product-specific export separator remained open. The copied checker accepted
all four resulting projects.

Codex passed with `gpt-6-luna` at low effort. Claude Code with
`claude-haiku-4-5` at low effort created local scratch records without updating
the canonical task. The required default-model retry used the installed
commands with the same restricted write scope and passed.

The focused runtime fixture also covers revocation excluding future use while
preserving the original project answer. Actual process interruption at both
promotion boundaries and broader conflict combinations remain open.
