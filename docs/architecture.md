# Architecture

How Silkdown turns a Markdown source string into a Typora and Obsidian style live-preview editor on top of CodeMirror 6.

## The model

The editor's document **is** the Markdown source string. The syntax tree is a separate, incrementally-maintained structure that points into that string. Decorations sit on top of source ranges and either style them, replace them with widgets, or hide them. Cursor position is just a number into the source.

That model is what makes "show markers when the cursor is on this line, hide them otherwise" naturally expressible. The `**` characters never leave the document — they are hidden by a decoration that goes away as soon as the selection touches them.

For contrast, ProseMirror-based editors (Milkdown, Tiptap, MDXEditor) store the document as an AST. When you type `**bold**`, an input rule consumes the asterisks and the document holds `{type: "text", marks: [{type: "strong"}], text: "bold"}`. The asterisks no longer exist anywhere — there is nothing to "reveal". The Live Preview UX is not retrofittable onto that model.

## State and view

`EditorState` is immutable. Every change produces a new state. `EditorView` renders a state to the DOM. Extensions register themselves into the state's extension list. You do not mutate the editor; you dispatch transactions.

## Decorations

Four types, all subclasses of `Decoration`:

| Type                 | Purpose                                        | Used in Silkdown for                                   |
| -------------------- | ---------------------------------------------- | ------------------------------------------------------ |
| `Decoration.mark`    | Add a class or attributes to a range           | Style headings, bold, italic                           |
| `Decoration.replace` | Hide a range or swap it for a widget           | Hide `**` markers; replace tables with rendered widget |
| `Decoration.widget`  | Insert a DOM widget at a position (zero-width) | Render checkbox UI inside `[ ]` lists                  |
| `Decoration.line`    | Add a class or attributes to a line wrapper    | Style heading line backgrounds                         |

Decorations are stored in `RangeSet`s, built efficiently with `RangeSetBuilder`. Order matters: ranges must be added in source order or the builder throws — see [Gotchas: decoration ordering](gotchas.md#decoration-ordering).

## Where decorations come from

CodeMirror exposes two ways to provide a `DecorationSet`:

- **`StateField<DecorationSet>`** — the decoration set is part of the state, recomputed on every transaction. Right when decorations depend only on document content, not the viewport.
- **`ViewPlugin`** — the decoration set is computed per-view, recomputed inside `update()`. Right when decorations depend on the viewport (visible range) or the selection.

Silkdown uses a `ViewPlugin`. Live Preview needs the viewport to skip work on offscreen content, and it needs the selection to drive the cursor-reveal behavior.

## `atomicRanges` and cursor motion

When you `Decoration.replace` a range, by default arrow-key cursor motion still passes through the replaced characters one position at a time. The cursor disappears into hidden text and the editor "feels haunted". The fix is to register the same decoration set as an `atomicRanges` facet so cursor motion skips the range as a unit:

```ts
EditorView.atomicRanges.of((view) => view.plugin(silkdownPlugin)?.decorations || Decoration.none);
```

This wiring is part of the plugin's `provide`. Removing it silently breaks cursor motion — see [Gotchas: block widgets and selection](gotchas.md#block-widgets-and-selection).

## The syntax tree

`syntaxTree(state)` returns the current Lezer tree. You walk it with `tree.iterate({ from, to, enter, leave })`. Each visited node has `name`, `from`, `to`.

Node names from `@lezer/markdown` Silkdown depends on include:

- Headings: `ATXHeading1`...`ATXHeading6`, `HeaderMark`
- Inline emphasis: `StrongEmphasis`, `Emphasis`, `EmphasisMark`, `InlineCode`, `CodeMark`
- Links and images: `Link`, `LinkMark`, `URL`, `Image`
- Code blocks: `FencedCode`, `CodeText`, `CodeInfo`
- Block elements: `Blockquote`, `QuoteMark`, `BulletList`, `OrderedList`, `ListItem`, `ListMark`, `Task`, `TaskMarker`, `HorizontalRule`, `Paragraph`
- Tables (parsed but not decorated as widgets): `Table`, `TableHeader`, `TableRow`, `TableCell`, `TableDelimiter`
- HTML: `HTMLTag`, `HTMLBlock`

Node names are the only reliable spec — inspect the tree at runtime with `tree.toString()` or by logging during iteration.

## The Live Preview algorithm

For each visible line, walk the syntax tree. For every "decorable" syntax node (an `EmphasisMark`, a `HeaderMark`, the URL portion of a `Link`, a whole `HorizontalRule`), compute the range of characters that should be hidden or replaced.

If the current selection overlaps or is adjacent to the relevant **parent** range — the whole `Emphasis`, the whole heading line, the whole `Link` — skip the decoration. Let the source show through. Otherwise, emit the decoration.

The result is a `DecorationSet` provided both as `decorations` (for rendering) and as `atomicRanges` (for cursor motion). The plugin's `update()` method recomputes this whenever the document changes, the viewport changes, or the selection changes.

That is the entire trick. Everything else — the per-node decorators in `packages/core/src/decorate/`, the widgets in `packages/core/src/widgets/`, the keymap, the URL policy — is implementation detail in service of this one loop.

## Where the code lives

```
packages/core/src/
├── index.ts        Public API: silkdown() factory
├── plugin.ts       The main ViewPlugin, the update() loop, the atomicRanges wiring
├── decorate/       One file per node family (inline, heading, link, list, block)
├── widgets/        DOM widgets used by Decoration.replace (image, hr, task checkbox)
├── theme.ts        Default base theme (CSS variables)
├── shortcuts.ts    Keymap (Mod+B, Mod+I, Mod+`, Enter list continuation)
└── util/           Selection and tree-walking helpers
```

The React adapter in `packages/react/src/` is a thin wrapper — see the package [README](../packages/react/README.md) for its contract.

## Further reading

- [CodeMirror 6 System Guide](https://codemirror.net/docs/guide/) — two hours up front saves a week of confused debugging if any of the concepts above are new.
- [Gotchas](gotchas.md) — the failure modes you will hit while extending or porting Silkdown.
