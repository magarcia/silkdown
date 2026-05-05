# packages/react — Agent Guide

Thin React wrapper around `@silkdown/core`. The component itself is small;
most logic lives in core. Read the root `AGENTS.md` first.

## Boundaries

- **Public API** is `src/index.ts` (`SilkdownEditor`, `SilkdownEditorProps`,
  `SilkdownHandle`). Any change there must be reflected in
  `packages/api-snapshot/src/consumer.ts`.
- **Peer deps**: `react`, `react-dom`, `@silkdown/core`, `@codemirror/state`,
  `@codemirror/view`. They stay in `peerDependencies` and in the `external`
  build callback.
- **Bundle budget**: 5 KB gzipped (excluding peer deps). Enforced by
  `pnpm size`.

## Wrapper invariants

These are the non-obvious rules. Breaking any of them silently destroys
cursor state, undo history, or scroll position in consumer apps.

- The mounting `useEffect` has an **empty dependency array**. Recreating
  `EditorView` on every render destroys CM6 state. To react to a prop change,
  dispatch a transaction inside a separate effect — never rebuild.
- `onChange` is held in a ref (`onChangeRef.current = onChange`) so a parent
  passing a new function reference doesn't trigger a recreate. Apply the
  same pattern to any future callback prop.
- The `value` prop syncs via `view.dispatch({ changes: ... })`, not by
  remounting. Compare against `view.state.doc.toString()` first to avoid
  no-op dispatches.
- The component is **controlled by source string**, not by document model.
  Don't introduce a separate document state.
- The imperative handle (`SilkdownHandle`) exposes only what consumers need —
  don't leak `EditorView` directly unless that becomes the documented API.

## Tests

- Tests live in `test/`. Real React-meets-CM6 lifecycle bugs (StrictMode
  double-mount, prop sync on rapid changes, ref stability across re-renders)
  are best caught here, not in core.
- The `react-best-practices` skill auto-triggers for changes in this
  package — its rules encode the wrapper invariants above.
