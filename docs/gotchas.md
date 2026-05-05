# Gotchas

Failure modes and edge cases that have a known answer. Read the relevant entry before designing new decoration code, adding a widget, or wiring Silkdown into a new framework.

The terminology here assumes you've read [Architecture](architecture.md).

## Peer-dependency identity

CodeMirror modules use **module-level identity** for facets, decorations, and state fields. Two copies of `@codemirror/state` in the same bundle silently break everything — facets don't match, decorations don't render, errors are inscrutable.

Mitigations:

- Every `@codemirror/*` and `@lezer/*` package stays in `peerDependencies`, not `dependencies`. Silkdown enforces this in `packages/core/package.json` and `packages/react/package.json`.
- Each library's bundler config lists those packages in its `external` callback. Silkdown does this in `vite.config.ts`. Bundling them duplicates module identity.
- In monorepos, hoist to the root via pnpm workspaces.
- For Obsidian plugins, follow Obsidian's approach and list them in `external` for your bundler.

## Decoration ordering

`RangeSetBuilder.add(from, to, decoration)` requires monotonically non-decreasing `from`. If your tree iteration revisits siblings or handles a parent and lets Lezer descend into its children for the same range, the builder throws at runtime.

Iterate the tree once in source order and emit in source order. After handling a node that owns its inline children (a heading, a link, an inline emphasis), `return false` from the `enter` callback so Lezer doesn't descend into them.

## Block widgets and selection

The cursor cannot enter a `block: true` replaced range via arrow keys. Period.

If you add block widgets, plan for click-to-edit and an explicit "Esc to exit, Enter to edit" affordance. Test arrow-key navigation in both directions around every new block widget.

## Active line vs active selection

Obsidian-style live preview reveals markers when the cursor is on the **line**. Typora reveals them when the cursor is on the **block**. Silkdown follows the Obsidian model.

The difference is invisible in static screenshots and very visible in use. New behavior here belongs in an e2e spec — the existing `e2e/reveal.spec.ts` pins down the line-based contract.

## IME composition (CJK, Korean, Japanese input)

Decorations changing during composition can confuse the IME and cause character drops. The plugin guards this at `packages/core/src/plugin.ts:61` by skipping decoration rebuilds while `EditorView.composing` is true. The contentEditable DOM stays stable for the duration of the composition.

The guard cannot be exercised from Playwright. `EditorView.composing` reads `view.inputState.composing`, which is only flipped by trusted browser composition events from a real platform IME (IMM/TSF on Windows, IMK on macOS, IBus/Fcitx on Linux). Synthetic `CompositionEvent`s dispatched by Playwright do not update the flag, so any automated test would silently pass without exercising the guard.

**Manual smoke procedure** (run before releasing changes that touch the decoration rebuild path):

1. Open the harness with a CJK IME active (e.g. Pinyin or Hiragana).
2. Place the cursor inside an empty bold pair: `****` with cursor at offset 2.
3. Compose a multi-character word (e.g. `你好` via `ni hao`, then commit).
4. Confirm the source becomes `**你好**` with no dropped characters and the bold decoration re-applies after composition ends.

Test with both the macOS Japanese IME and a Windows IME — they behave differently.

## Mobile

CodeMirror has decent mobile support, but touch-to-position-cursor on a heavily decorated document needs testing. Disable some decorations on touch devices if they hurt usability. (Obsidian Mobile took a year to stabilize on this.)

## Large documents

The plugin's `build()` iterates `view.visibleRanges`, not the whole document. A 10k-line file is cheap when only the visible 80 lines walk the tree.

If you add an extension that needs the **full** syntax tree (a table of contents, an outline), 100k-line documents will lag. Use `tree.iterate` with explicit `from` and `to` bounds; never walk the whole tree from extension code.

## Embedded code blocks

`@codemirror/lang-markdown` accepts a `codeLanguages` option that resolves info strings (`js`, `python`) to `LanguageDescription`s, which Lezer mounts as overlays. The default in `silkdown()` is `@codemirror/language-data`'s `languages` array — Lezer lazy-loads each language package on demand. Don't pre-bundle every language; that doubles your bundle size.

Constrain the set with the `codeLanguages` option:

```ts
import { javascript, python } from "@codemirror/language-data";
silkdown({ codeLanguages: [javascript, python] });
```

## Frontmatter (YAML)

`@lezer/markdown` doesn't parse frontmatter by default. Add a `parseBlock` extension that consumes YAML frontmatter as a single node, then style it as code. Existing snippets in the lezer-markdown discussions do this in roughly 30 lines.

## Wikilinks (`[[...]]`)

Same story: not in CommonMark or GFM. Add an inline parser extension that, on `[`, looks ahead for `[`, then for `]]`. Emit a custom node, then write a decorator that swaps it for a clickable widget.

## Server-side rendering

CodeMirror is browser-only — it touches `document` in module init paths. SSR-safe usage means dynamic-importing the editor inside an effect.

The React adapter at `packages/react/src/SilkdownEditor.tsx` is already SSR-safe: `useEffect` runs client-only, and the host `<div>` renders empty on the server. For Next.js 13+, mark the wrapper file with `"use client"` and that's enough.

If your bundler is strict, gate the import:

```tsx
const [Editor, setEditor] = useState<typeof SilkdownEditor | null>(null);
useEffect(() => {
  import("@silkdown/react").then((m) => setEditor(() => m.SilkdownEditor));
}, []);
```
