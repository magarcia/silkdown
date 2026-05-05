# @silkdown/core

Framework-agnostic CodeMirror 6 extensions for Typora and Obsidian style live-preview Markdown editing. Markers hide when the cursor is on a different line and reveal when the cursor is on the same line.

## Install

```bash
pnpm add @silkdown/core \
  @codemirror/state @codemirror/view @codemirror/language \
  @codemirror/lang-markdown @codemirror/language-data @codemirror/commands \
  @lezer/common @lezer/highlight @lezer/markdown
```

The CodeMirror and Lezer packages are peer dependencies. CM6 uses module-level identity for state fields and decorations; multiple copies in the same bundle break it. See [docs/gotchas.md — Peer-dependency identity](../../docs/gotchas.md#peer-dependency-identity).

## Usage

```ts
import { EditorState } from "@codemirror/state";
import { EditorView, basicSetup } from "codemirror";
import { silkdown } from "@silkdown/core";
import "@silkdown/core/theme.css";

new EditorView({
  state: EditorState.create({
    doc: "# Hello\n\nWorld with **bold** text.",
    extensions: [basicSetup, silkdown()],
  }),
  parent: document.querySelector("#editor")!,
});
```

### What `silkdown()` includes

`silkdown()` returns a CodeMirror `Extension` array combining:

- `markdown()` from `@codemirror/lang-markdown`, with GFM enabled and `@codemirror/language-data` wired in for fenced-code highlighting.
- The `silkdownPlugin` ViewPlugin (the live-preview decorations, plus `EditorView.atomicRanges` so hidden marks act as a single cursor stop).
- `history()` from `@codemirror/commands` and the matching `historyKeymap`.
- The Silkdown markdown keymap (toggle bindings + Enter list-continuation).
- `EditorView.lineWrapping`.
- A click handler that opens link widgets in a new tab.
- The `baseTheme` for inline marks and other built-in classes.

`silkdown()` does **not** include `basicSetup`. Compose it yourself so you can mix in line numbers, gutters, bracket matching, and so on. If you don't want `basicSetup`, just drop it; the editor still works.

## Keymap

Registered at `Prec.high` so `basicSetup`'s keymaps don't shadow them.

| Key      | Action                                                             |
| -------- | ------------------------------------------------------------------ |
| `Mod-b`  | Toggle `**bold**` around the selection or word at cursor           |
| `Mod-i`  | Toggle `*italic*` around the selection or word at cursor           |
| `Mod-\`` | Toggle `` `code` `` around the selection or word at cursor         |
| `Enter`  | Continue list markers (delegates to `insertNewlineContinueMarkup`) |

`Mod` resolves to `Cmd` on macOS and `Ctrl` elsewhere. Toggle behavior: when the cursor or selection is inside a node of the matching type, the wrapping markers are removed; otherwise the selection (or the word at cursor) is wrapped.

## Theme

Import the stylesheet alongside the extension:

```ts
import "@silkdown/core/theme.css";
```

Override any of these CSS variables to customize. All variables are declared on `:root`.

| Variable                           | Default                  | Purpose                                                                                     |
| ---------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| `--silkdown-h1-size`               | `2em`                    | Heading 1 font size                                                                         |
| `--silkdown-h2-size`               | `1.5em`                  | Heading 2 font size                                                                         |
| `--silkdown-h3-size`               | `1.25em`                 | Heading 3 font size                                                                         |
| `--silkdown-h4-size`               | `1.1em`                  | Heading 4 font size                                                                         |
| `--silkdown-h5-size`               | `1em`                    | Heading 5 font size                                                                         |
| `--silkdown-h6-size`               | `0.9em`                  | Heading 6 font size                                                                         |
| `--silkdown-heading-weight`        | `700`                    | Heading font weight                                                                         |
| `--silkdown-heading-line-height`   | `1.25`                   | Heading line height                                                                         |
| `--silkdown-heading-margin-top`    | `0.6em`                  | Heading top margin                                                                          |
| `--silkdown-heading-margin-bottom` | `0.3em`                  | Heading bottom margin                                                                       |
| `--silkdown-code-bg`               | `rgba(135,131,120,0.15)` | Inline code background                                                                      |
| `--silkdown-code-color`            | `inherit`                | Inline code text color                                                                      |
| `--silkdown-blockquote-border`     | `3px solid currentColor` | Blockquote left border                                                                      |
| `--silkdown-blockquote-padding`    | `0.6em`                  | Blockquote inner padding                                                                    |
| `--silkdown-blockquote-color`      | `rgba(0,0,0,0.65)`       | Blockquote text color                                                                       |
| `--silkdown-link-color`            | `#2563eb`                | Link text color                                                                             |
| `--silkdown-hr-color`              | `rgba(0,0,0,0.15)`       | HR rule color                                                                               |
| `--silkdown-mark-opacity`          | `0.4`                    | Opacity for revealed markers (`**`, `*`, `` ` ``, `#`, `>`, ...) so the prose stays primary |

Example, a warm theme:

```css
:root {
  --silkdown-h1-size: 2.6em;
  --silkdown-link-color: #f97316;
  --silkdown-code-bg: rgba(249, 115, 22, 0.18);
}
```

The example app at `examples/vite-react` ships with light, dark, and custom variants you can cycle through.

## Options

```ts
silkdown({
  // Skip rendering for these node names. Useful for debugging or opt-out.
  disable: ["Image"],
  // Override the URL policy applied to link href and image src.
  urlPolicy: (url) => (url.startsWith("https://trusted.example/") ? url : null),
  // Constrain the lazy-loaded fenced-code language set.
  codeLanguages: [
    /* a subset of @codemirror/language-data */
  ],
});
```

### URL policy

Image `src` and link `href` are filtered through `defaultUrlPolicy` before they reach the DOM. The default allowlist accepts `http://`, `https://`, `data:image/*`, and relative URLs with no explicit scheme (`/foo`, `./foo`, `../foo`, `#anchor`, `docs/page.md`). Anything else (notably protocol-relative URLs, `javascript:`, `vbscript:`, `file:`) is blocked: the link or image renders as inert text instead of an executable widget. Override via `silkdown({ urlPolicy: yourPolicy })`. A policy returning `null` blocks the URL; returning a string accepts (and may rewrite) it.

### Fenced code

Code fences are highlighted **in place** via `@codemirror/lang-markdown`'s `codeLanguages` option (no block widget, no click-to-edit). By default the full `@codemirror/language-data` set is wired in and lazy-loaded by Lezer on demand. Constrain it by passing your own array:

```ts
import { javascript, python } from "@codemirror/language-data";
import { silkdown } from "@silkdown/core";

silkdown({ codeLanguages: [javascript, python] });
```

### GFM and tables

GFM is enabled by default. Strikethrough (`~~text~~`) and task lists (`- [ ] / - [x]`) are decorated and interactive. **Tables parse but are not decorated as widgets**; they render as plain markdown source.

## API

| Export                                                  | Description                                                                   |
| ------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `silkdown(opts?)`                                       | The bundled extension. Most consumers use this.                               |
| `silkdownPlugin(opts?)`                                 | The live-preview ViewPlugin only, for manual composition.                     |
| `markdownKeymap`                                        | The keymap (Mod+B/I/\` and Enter) at `Prec.high`.                             |
| `baseTheme`                                             | The theme extension only.                                                     |
| `defaultUrlPolicy`, `safeUrl`                           | The default URL allowlist and a helper that runs a string through any policy. |
| `SilkdownOptions`, `SilkdownPluginOptions`, `UrlPolicy` | Public types.                                                                 |
