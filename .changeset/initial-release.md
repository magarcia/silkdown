---
"@silkdown/core": minor
"@silkdown/react": minor
---

Initial v0.1.0 release.

Silkdown is a Typora and Obsidian style live-preview Markdown editor for CodeMirror 6. The first release ships:

- `@silkdown/core` — framework-agnostic CM6 extension. The `silkdown()` factory composes the markdown language, the live-preview ViewPlugin, history, line wrapping, the Mod+B/I/\` toggle keymap, the link click handler, and the base theme. Decorators cover ATX headings, bold, italic, strikethrough, inline code, blockquotes, bullet/ordered/task lists, links, images, horizontal rules, and fenced code (highlighted in place via `@codemirror/language-data`).
- `@silkdown/react` — `<SilkdownEditor>` controlled component plus a `forwardRef` handle exposing `getValue`, `setValue`, and `view`. Prop sync uses an annotation so the listener does not echo external `value` updates back through `onChange`.

Tables parse but render as plain markdown source. The table widget ships in v2.
