# Silkdown Agent Guide

This is the canonical guide for automated coding agents working on silkdown.
Per-agent files at the root (`CLAUDE.md`, `GEMINI.md`, `OPENCODE.md`) are
symlinks to this document so every agent reads the same instructions.

## Layout

```
packages/core           framework-agnostic CodeMirror 6 extension
packages/react          React wrapper around @silkdown/core
packages/e2e-harness    Vite app driven by Playwright (private)
packages/api-snapshot   public-API type gate (private)
examples/vite-react     demo app
e2e/                    Playwright specs
docs/                   architecture model + curated gotcha list
.agents/                shared agent configuration (skills, hooks, rules)
```

Each `packages/*` directory has its own `AGENTS.md` with package-scoped rules.
Read it before touching the package. Read `docs/architecture.md` before
touching the decoration pipeline; read `docs/gotchas.md` before designing
new decoration or widget code.

## Working rules

These are judgment calls not enforceable by tooling.

- **Small, behavior-preserving refactors by default.** Broader changes only
  when explicitly asked.
- **IMPORTANT — public API gate.** The public API is the surface re-exported
  from `packages/*/src/index.ts`. Any change there MUST be mirrored in
  `packages/api-snapshot/src/consumer.ts` in the same commit. Skipping this
  is the most-violated rule across coding agents on this repo. The
  api-snapshot typecheck is the visible signal that a breaking change
  happened.
- **CodeMirror and Lezer packages are runtime peer boundaries.** They live in
  `peerDependencies` and in each library's `external` build callback. Two
  copies of `@codemirror/state` in a consumer's bundle silently break facets
  and decorations — never bundle them.
- **Don't hide invalid states with broad fallback logic.** Validate unknown
  external input at boundaries (`UrlPolicy`, options objects, parser
  callbacks) and fail clearly otherwise. Internal code trusts the types.
- **Don't revert unrelated changes in a dirty worktree.** If something looks
  unfamiliar, ask before deleting.

## Verification

While developing, run the narrowest relevant command — `pnpm --filter
<package> test`, `pnpm --filter <package> typecheck`, etc. Before finalizing
broad code-quality changes or anything that touches build/runtime wiring, run
`pnpm verify` (typecheck + lint + format check + tests + build + size).

Run `pnpm test:e2e` whenever you change browser behavior, editor interaction,
Vite setup, or package install/runtime wiring. The e2e harness lives in
`packages/e2e-harness` (port 4174) and the example app in `examples/vite-react`
(port 5173) — both are started automatically by Playwright.
