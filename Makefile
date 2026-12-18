# Voidra Project — local setup & run (uses pnpm)
# Run `make help` for targets.
SHELL := /bin/bash
.SHELLFLAGS := -eu -o pipefail -c
ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))
.DEFAULT_GOAL := help
DRY_RUN ?= 0
SKILLS_REPO ?=
VERSION ?=
BUMP ?=
export DRY_RUN SKILLS_REPO VERSION BUMP

.PHONY: help \
        install setup \
        build dev native e2e package-dir package-dmg smoke-packaged \
        lint format typecheck deprecations check clean \
        test test-watch gen gen-check skills-test skills-link skills-sync deploy release-preview release release-finish

help: # Show this help
	@awk 'BEGIN {FS = ": *#+ *"; printf "\nUsage:\n  make \033[36m<target>\033[0m\n"} /^[a-zA-Z0-9_-]+( +[a-zA-Z0-9_-]+)*: *#/ { gsub(/ +/, ", ", $$1); printf "  \033[36m%-25s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

# ── Setup ────────────────────────────────────────────────────────────
install: # Install pinned workspace dependencies
	@cd "$(ROOT)" && pnpm install --frozen-lockfile

setup: # Install dependencies and show next steps
	@$(MAKE) install native
	@printf 'Next: make check, then make dev.\n'

# ── App ──────────────────────────────────────────────────────────────
build: # Compile tooling, format package and desktop
	@cd "$(ROOT)" && pnpm build

# ── Quality ──────────────────────────────────────────────────────────
lint: # Check code formatting and lint rules
	@cd "$(ROOT)" && pnpm lint

format: # Apply formatting and safe lint fixes
	@cd "$(ROOT)" && pnpm format

typecheck: # Check strict TypeScript projects
	@cd "$(ROOT)" && pnpm typecheck

deprecations: # List deprecations and reject invalid deadlines
	@cd "$(ROOT)" && pnpm deprecations

check: # Run lint, typecheck, tests, deprecations and generated reference check
	@$(MAKE) lint typecheck test deprecations gen-check

clean: # Remove build, package, test and coverage output
	@cd "$(ROOT)" && rm -rf .cache/typecheck coverage packages/voidra/dist packages/voidra/tsconfig.tsbuildinfo apps/desktop/dist apps/desktop/out apps/desktop/.next apps/desktop/release apps/desktop/test-results

# ── Test ─────────────────────────────────────────────────────────────
test: # Run unit and integration tests with coverage gates
	@cd "$(ROOT)" && pnpm test

skills-test: # Run standalone unit and integration tests with coverage reporting
	@cd "$(ROOT)" && pnpm --filter voidra build && pnpm exec vitest run --config vitest.skills.config.ts --coverage

test-watch: # Watch unit and integration tests
	@cd "$(ROOT)" && pnpm test:watch

gen: # Generate format schemas and shared references
	@cd "$(ROOT)" && pnpm gen

gen-check: # Reject stale generated format references
	@cd "$(ROOT)" && pnpm gen:check

dev: # Build and open the desktop app
	@cd "$(ROOT)" && pnpm dev

native: # Rebuild SQLite for Electron's ABI
	@cd "$(ROOT)" && pnpm native

e2e: # Run Electron accessibility and workflow tests
	@cd "$(ROOT)" && pnpm e2e

package-dir: # Package the unsigned arm64 app directory
	@cd "$(ROOT)" && pnpm package:dir

package-dmg: # Build the unsigned Apple Silicon DMG without publishing
	@cd "$(ROOT)" && pnpm --filter voidra-project package:dmg

smoke-packaged: # Start the packaged app and verify native SQLite
	@cd "$(ROOT)" && pnpm smoke:packaged

skills-link: # Link development skills in this project or PROJECT folder
	@cd "$(ROOT)" && node tools/run-engine/scripts/link.ts "$(if $(PROJECT),$(PROJECT),$(ROOT))"

skills-sync: # Validate and publish release skill copies (DRY_RUN=1 previews, SKILLS_REPO selects a clone)
	@cd "$(ROOT)" && node tools/skills-distribution/scripts/sync.ts

# ── Deploy ───────────────────────────────────────────────────────────
deploy: # Run interactive Xeploy (installs with Bun if missing)
	@cd "$(ROOT)" && \
		{ command -v bun >/dev/null 2>&1 || { printf 'Bun is required for make deploy.\n' >&2; exit 1; }; } && \
		xeploy_bin="$$(command -v xeploy || true)" && \
		if [ -z "$$xeploy_bin" ]; then \
			bun add --global --exact xeploy@1.4.2 || exit "$$?"; \
			xeploy_bin="$$(bun pm bin --global)/xeploy" || exit "$$?"; \
		fi; \
		bun "$$xeploy_bin"

release-preview: # Preview a Xeploy bump without changes (BUMP=patch|minor|major or VERSION=X.Y.Z)
	@cd "$(ROOT)" && bun run tools/release-engine/scripts/preview.ts

release: # Align, check, tag and publish (BUMP=patch|minor|major or VERSION=X.Y.Z)
	@cd "$(ROOT)" && node tools/release-engine/scripts/prepare-tag.ts

release-finish: # Verify and finish remaining publication checkpoints for an existing VERSION
	@cd "$(ROOT)" && node tools/release-engine/scripts/finish.ts
