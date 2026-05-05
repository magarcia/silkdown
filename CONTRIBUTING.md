# Contributing to Silkdown

Thanks for considering a contribution. Silkdown is a CodeMirror 6 extension for
Typora/Obsidian-style live-preview Markdown editing; the surface area is small
and intentionally so. Most useful contributions are bug fixes, decoration
edge-cases, and documentation improvements.

## Development setup

You need Node 22 or newer and `pnpm@11.0.6` (pinned via `packageManager`).
Easiest path is corepack:

```bash
corepack enable
corepack pnpm@11.0.6 install
```

Then:

```bash
pnpm dev          # demo at http://localhost:5173
pnpm test         # unit + integration tests across packages
pnpm test:e2e     # Playwright suite (boots harness + example automatically)
pnpm verify       # full pre-PR check: typecheck + lint + format + tests + build + size
```

## Repository layout

```
packages/core           framework-agnostic CodeMirror 6 extension
packages/react          React wrapper around @silkdown/core
packages/e2e-harness    Vite app driven by Playwright (private)
packages/api-snapshot   public-API type gate (private)
examples/vite-react     demo app
e2e/                    Playwright specs
docs/                   architecture model + curated gotcha list
```

`AGENTS.md` files at the root and inside each package document the
package-scoped invariants. Read the relevant one before opening a PR that
touches a package.

## Making changes

- **Branch from `main`.** Keep PRs focused; one logical change per PR.
- **Run `pnpm verify`** before pushing. CI runs the same set.
- **Add a changeset** for any change consumers will see:
  ```bash
  pnpm changeset
  ```
  Pick the right bump (patch/minor/major) and write a one-line note. The
  release workflow consumes these on merge to `main`.
- **Update `packages/api-snapshot/src/consumer.ts`** in the same PR if you
  change public exports from `@silkdown/core` or `@silkdown/react`. The
  api-snapshot typecheck is the visible signal that an API surface changed.
- **Tests.** New behavior needs a test. Pure logic goes in unit tests
  (`packages/*/test/util/`); behavior that needs an `EditorView` goes in
  integration tests (`packages/*/test/integration/`); real cursor, IME, and
  selection behavior goes in `e2e/`.

## Pull request review

Reviewers look for:

- Did the public API change? If yes, is `consumer.ts` updated and is there
  a changeset noting the bump?
- Are CodeMirror and Lezer packages still in `peerDependencies` and the
  `external` build callbacks?
- For decoration changes: does it iterate `view.visibleRanges` (not the
  whole document)? Does it `return false` after handling a node that owns
  its inline children?
- Tests reflect behavior, not implementation details.

`docs/gotchas.md` is the curated list of failure modes — if you're touching
any of those areas, the PR description should call out which one.

## Reporting bugs and requesting features

Use the issue templates in `.github/ISSUE_TEMPLATE/`. For bugs, a
minimal-reproducible example is the single most useful thing you can attach.

## Security

Don't open a public issue for security findings. See `SECURITY.md`.

## License

By contributing, you agree your contributions are licensed under the project's
MIT license.
