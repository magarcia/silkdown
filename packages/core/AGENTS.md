# packages/core — Agent Guide

The framework-agnostic CodeMirror 6 extension. The only package that defines
public Live Preview behavior. Read the root `AGENTS.md` first.

## Boundaries

- **Public API** is whatever `src/index.ts` re-exports. Any change there must
  be reflected in `packages/api-snapshot/src/consumer.ts` in the same commit.
- **Peer deps**: every `@codemirror/*` and `@lezer/*` import must stay in
  `peerDependencies` and be listed in the `external` callback in
  `vite.config.ts`. Bundling them duplicates module identity and silently
  breaks facets, decorations, and atomic ranges in consumer apps.
- **No framework imports.** This package must run unmodified in vanilla JS,
  Electron, custom elements, etc. React-specific glue lives in
  `packages/react`.
- **Bundle budget**: 30 KB gzipped (excluding peer deps). Enforced by
  `pnpm size`. New imports either fit or get lazy-loaded.

## Decoration pipeline invariants

- All decorations come from `plugin.ts` via a single `ViewPlugin`.
  Decorations recompute on `docChanged`, `viewportChanged`, `selectionSet`,
  or syntax-tree change. Don't add a parallel `StateField<DecorationSet>`
  unless you remove the corresponding logic from the plugin.
- `RangeSetBuilder.add(from, to, decoration)` requires monotonically
  non-decreasing `from`. If you both handle a parent node and let Lezer
  descend into its children, you'll throw at runtime.
- After handling a node that owns its inline children (heading, link, inline
  emphasis), `return false` from the `enter` callback so Lezer doesn't
  descend.
- `atomicRanges` is wired through the plugin's `provide`. Removing that
  wiring makes cursor motion pass through replaced regions character by
  character — the editor "feels haunted".
- Iterate `view.visibleRanges`, not the whole document. A 10k-line file is
  cheap when only the visible 80 lines walk the tree.

## Tests

- Pure logic (selection, URL policy) goes in `test/util/`. Behavior that
  needs an `EditorView` goes in `test/integration/`.
- The `tdd` skill is the right loop for new behavior — vertical tracer-bullet
  slices, not horizontal.
- For real cursor and IME behavior, only Playwright catches it. Add an `e2e/`
  spec instead of a unit test.

## Reference

See `docs/architecture.md` and `docs/gotchas.md` (root) for the Live Preview
model and the authoritative footgun list.
