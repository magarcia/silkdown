# Silkdown UX guide

The desired editing experience for Silkdown, distilled from primary-source
user feedback across the live-preview / hybrid-markdown editor category.
This document is the design intent. It is not a feature list — it is a list
of behaviors the editor must guarantee and a list of behaviors it must
refuse, even when one is easier to ship than the other.

The rules are concrete because the failures we are avoiding are concrete.
Every "DON'T" below corresponds to a complaint that recurs across multiple
apps and multiple users; the underlying problem is rarely that the feature
is missing, it is that the implementation violates an expectation the user
cannot articulate but feels immediately.

---

## Principles

Six rules dominate everything else. When a tradeoff arises, resolve it
against these:

1. **Layout stability beats visual elegance.** Anything that shifts the
   position of characters under the user's eye while they are typing or
   reading is worse than the equivalent decoration that doesn't shift.
   "It looks slightly nicer" is not worth "the cursor jumped." This is the
   single most repeated complaint across the category and the easiest one
   to ship a regression of.
2. **The cursor is sacred.** It does not move unless the user moved it.
   Mode toggles, decoration rebuilds, IME flushes, viewport resizes,
   theme switches, and async parses must all preserve caret and scroll
   transactionally. Every category of "cursor jumped to top" is a
   transaction-boundary bug.
3. **Trust the source.** The document on disk is the source of truth.
   Editing must never silently rewrite, normalize, or reformat content
   the user did not touch. Even improvements are betrayals if the user
   did not ask for them.
4. **Round-trip everything.** Anything the editor reads, it must be able
   to write back unchanged. Frontmatter, list numbering, whitespace,
   marker style — if the editor lossily normalizes any of these, the user
   will discover it the worst way: by losing data they expected back.
5. **Decorations follow the viewport.** Recompute only what is visible.
   Re-parse only what changed. The category-wide performance cliff at
   ~2k–10k lines is the symptom of full-document work on every keystroke.
6. **Make the rendered view feel like it cannot fail.** When the user is
   reading or scrolling, nothing flickers, no widget redraws, no marker
   pops in or out. The reading experience must be perfectly still.

---

## 1. Caret and cursor behavior

### DO

- Preserve cursor position across every state transition: mode toggle,
  focus return, viewport relayout, async parse completion, theme change,
  decoration rebuild, IME composition end, image load.
- Preserve scroll position alongside the cursor on every transition.
  If the cursor must move (e.g., it landed inside a now-replaced block
  widget), bring its new visible position into view without re-anchoring
  the rest of the viewport.
- When the user clicks on visible content, place the cursor at the visual
  position they clicked, not at a logically-adjacent position the parser
  prefers.
- Make cursor motion through hidden / replaced ranges atomic — one keypress
  steps over the entire hidden region, not character-by-character into
  invisible text.
- When the editor loads a document, place the cursor where the user last
  left it if known, otherwise at the start of the first visible line of
  content (skipping past frontmatter).
- After paste, place the cursor at the end of the pasted region. After
  undo, place the cursor where it was at the time of the undone edit.

### DON'T

- Move the cursor as a side effect of a checkbox toggle, a link click, an
  image load, a syntax-tree update, a theme reload, or a panel resize.
- Re-anchor the cursor to "logical position 0" on focus, refocus, or
  re-render. This is the single most-cited mobile bug across the category.
- Snap the viewport back to the caret when the user scrolls away
  intentionally. Scrolling is reading; reading is not editing.
- Trap the cursor inside a block widget at end-of-document with no
  keyboard escape. Always provide a way out via keyboard alone.
- Shift the cursor by even one character when revealing or hiding a
  marker around it. If revealing changes layout, do not reveal during
  active input.

### Tradeoff: edge-of-marker placement

Clicking exactly at the boundary between visible content and a hidden
marker (`|**bold**` vs `**|bold**`) is ambiguous. Pick the rule "cursor
lands inside the styled run" and apply it consistently. The rule itself
matters less than the fact that the rule is invariant.

---

## 2. Marker reveal and layout stability

### DO

- Reveal hidden syntax markers when the cursor enters the styled range,
  hide them again when it leaves — but only if doing so causes zero
  layout shift. If reveal would shift surrounding text, prefer "always
  visible but visually de-emphasized" (low-contrast color, smaller
  weight) over "hidden but reflowing on cursor proximity."
- Keep the rendered glyph and the source marker in the same baseline,
  same line height, same advance width when both are present.
- When inside a styled run, render markers in a way that keeps line
  metrics identical to when the markers are hidden — typically by
  using the same font and weight as the surrounding text.
- Provide a global "always show source" toggle for users who prefer
  predictability over rendered cleanliness. This is a meaningful minority
  preference, not an edge case.

### DON'T

- Animate marker appearance / disappearance during typing. Animation on a
  per-keystroke event causes nausea and obscures input feedback.
- Reveal markers on hover. Hover is for inspection, not editing intent.
- Hide the markers of a styled run while the user is selecting across it.
  Selection requires character-accurate visibility.
- Lay out hidden markers as zero-width and then re-render them as their
  natural width on cursor entry. The width change is the layout shift.

### Tradeoff: reveal on cursor vs always-visible

Some users want syntax always visible (predictable, source-faithful);
some want it hidden until needed (clean, prose-like). The default should
be "hidden when not editing this run, in-place reveal with no shift when
editing it." Both extremes should be reachable via a single setting.

---

## 3. Block widgets (tables, code blocks, math, callouts, embeds)

Block widgets are the hardest UX surface in the category. Failure here
is the most common reason users abandon a live-preview editor.

### DO

- Render the block as the user expects to see it (table grid, math glyph,
  highlighted code, rendered diagram) when the cursor is outside it.
- Allow click-to-edit: clicking inside a rendered widget places the cursor
  at the corresponding position in the source, switching that widget — and
  only that widget — into edit mode.
- Preserve the widget's outer dimensions across the edit/render transition.
  The block must not change height, width, or vertical position when the
  cursor enters or leaves it.
- For tables, allow per-cell editing: clicking one cell makes only that
  cell editable, not the entire table. Tab moves to the next cell, Tab in
  the last cell appends a new row.
- Provide an obvious keyboard escape from every block widget: Esc to exit
  edit mode for that block, arrow keys at edges to move out, Cmd/Ctrl+Enter
  to commit and exit.
- When entering a block via arrow keys from outside, place the cursor at
  the boundary closest to where the user came from (left arrow into a
  block from the right places cursor at end, etc.).
- Render math, diagrams, and embeds asynchronously. While loading, show a
  placeholder of the same dimensions as the eventual render — never the
  raw source. The render replaces the placeholder when ready.
- Give every code block a copy button, a language indicator, and a
  toggle for soft-wrap. The wrap default has no winning answer; ship a
  per-block toggle.

### DON'T

- Collapse the entire block to its raw source as soon as the cursor enters
  it. This is the "flash of source" failure and is the single most-cited
  complaint about hybrid editors.
- Let the user single-click on a link or embed and have the editor follow
  the link instead of placing the cursor. Navigation belongs on
  Cmd/Ctrl+click; bare click is editing intent.
- Render block widgets synchronously on every keystroke. Math, diagrams,
  and tables are too expensive — render on idle or after a debounce.
- Allow keystrokes to be lost when the user types into a block that is
  still asynchronously rendering. Buffer input until the widget is ready.
- Permit block widgets to overflow horizontally without scroll — code
  blocks especially must scroll within their bounds, not push siblings.
- Drop user input when an embed fails to load. Insert a clear error
  affordance, not silence.

### Tradeoff: progressive vs whole-block edit

Editing one row of a table without re-flowing the whole table is the
gold standard but technically demanding. The acceptable fallback:
keep the table rendered while a single row enters edit mode, do not
collapse the entire block. The unacceptable failure: the entire block
becoming raw source on edit.

---

## 4. Inline marks (bold, italic, code, strikethrough, links)

### DO

- Hide the surrounding markers (`**`, `*`, `` ` ``, `~~`, `[…](…)`) when
  the cursor is outside the styled range.
- Reveal them in-place when the cursor enters or is adjacent to the
  range, with no layout shift (see §2).
- Render `[text](url)` as just `text`, styled as a link, with the URL
  hidden. Reveal the URL only when the cursor enters the link or when
  hovered with a modifier key held.
- For inline code, apply a subtle background and a monospace font; the
  styling itself signals "this is code" without needing the backticks
  visible.
- Make Cmd/Ctrl+B, Cmd/Ctrl+I, Cmd/Ctrl+K (link), Cmd/Ctrl+E (inline code)
  toggle the corresponding marker around the current selection or word.
- When toggling a marker over a selection, leave the cursor at the end of
  the now-styled run, not at an unrelated position.
- Support keyboard exit from a styled run by typing the closing marker
  (typing `**` at the end of `**bold` exits the bold and continues plain).

### DON'T

- Auto-expand a link's source representation when the cursor approaches.
  Reveal what is needed to edit, nothing more.
- Render two competing forms of the same content (e.g., a rendered link
  glyph and a source `[text](url)` simultaneously). Pick one form per
  cursor position.
- Treat inline HTML, raw URLs, or shortcodes as "render in place"
  candidates without an explicit user opt-in. Show them as source by
  default; rendering is a feature, not a default.
- Move the cursor to a "wrong location" after the user navigates to end
  of line with Cmd/Home/End across a styled run. The visible position
  must match the logical position.

---

## 5. Lists and checkboxes

### DO

- Continue the list on Enter: pressing Enter on a non-empty list item
  creates a new item at the same indent level with the same marker.
- Terminate the list on Enter on an empty item: the empty item is removed
  and the cursor moves to a fresh paragraph at the prior indent level.
- Indent / outdent with Tab and Shift+Tab while inside a list, regardless
  of cursor position within the line.
- Preserve the user's choice of marker style (`-` vs `*` vs `+`,
  `1.` vs `1)`, `1. 1. 1.` vs `1. 2. 3.`) on save. Do not normalize.
- Toggle a checkbox in-place when the user clicks the checkbox glyph, with
  no cursor movement, no scroll movement, and no visible reflow.
- Strike through completed checkbox text by default, with a setting to
  disable. The visual feedback is essential for task-management workflows.
- Aggregate child checkbox state to the parent checkbox where the user
  has nested them, optionally — both behaviors are wanted.

### DON'T

- Auto-renumber `1. 1. 1.` to `1. 2. 3.` on save. Diff-friendly numbering
  is a deliberate choice; rewriting it destroys the user's intent and
  poisons their version control.
- Promote a Tab keystroke at the start of a list line to a code-block
  indent. Tab is indent in lists, period.
- Insert blank lines between list items as a side effect of editing one
  item. The content of other items must not change.
- Move the cursor as a side effect of a checkbox toggle.
- Inherit the numbering of a previous, separate list when the user starts
  a new list later in the document.
- Shift the rendered position of checkbox text relative to the box when
  the box is toggled. The baseline must not move.

---

## 6. Selection and copy/paste

### DO

- Select what the user sees. If the rendered view shows `bold` (with the
  asterisks hidden), shift-arrow selection over the visible word selects
  the corresponding source range including the markers, but the visual
  selection matches the visible text.
- Copy to clipboard with two payloads simultaneously: the markdown source
  as `text/plain` and the rendered HTML as `text/html`. The destination
  app picks the format it wants.
- Provide explicit "Copy as Markdown" and "Copy as Rendered HTML" commands
  for users who need to override the heuristic.
- On paste, prefer the most-structured form available: HTML if present,
  converted to markdown; otherwise plain text. Convert only at the paste
  boundary; do not transform clipboard contents in flight.
- When pasting into a code block, paste verbatim — strip HTML, ignore
  smart-quote substitution, ignore input rules.
- When pasting a URL over a non-empty selection, wrap the selection as
  `[selection](pasted-url)`. When pasting over an empty selection, insert
  the URL as a markdown autolink.
- Preserve user-typed whitespace, tab characters, and trailing spaces in
  copied output.

### DON'T

- Paste raw markdown source (`#`, `**`, `[…]`) into rich-text destinations
  silently. The user copied from a styled view; they expect rich text.
- Strip indentation from copied list items.
- Convert non-breaking spaces, em-dashes, smart quotes, or other
  characters during paste unless the user explicitly opted in.
- Lose checkbox state when cutting and re-pasting a task line.
- Auto-link a pasted URL inside an existing link or inside a code block.
- Default to "rich text" copy on platforms where the destination is more
  often a code editor or shell. Default to source; let the user override.

### Tradeoff: dual-payload clipboard

The dual `text/plain` + `text/html` clipboard pays off everywhere except
when the user wants the inverse of the destination's heuristic.
Surface the override as a single keyboard shortcut, not a buried menu.

---

## 7. Find and replace

### DO

- Search the source by default. Hidden URLs, alt text, footnote
  definitions, and frontmatter values are findable.
- Highlight matches in both the rendered view and (when toggled) the
  source view, with the same visual treatment.
- Provide a "match visible text only" toggle for users who want to find
  what they see, not what is in the source.
- Support regex with capture groups in replace.
- Re-render the affected widget when a replace touches a rendered region
  (image src, math source, link URL).
- Keep the find/replace inputs keyboard-focused after replace; do not
  steal focus back to the editor on each operation.

### DON'T

- Replace the rendered text and silently leave the source unchanged. Find
  and replace operate on the source.
- Move the cursor or scroll position when find is closed without a match.
- Auto-correct the find input itself. Treat search inputs as code, not
  prose.
- Stick the cursor on the same match after consecutive replace clicks —
  each replace must advance.

---

## 8. Frontmatter and metadata

### DO

- Preserve frontmatter byte-for-byte unless the user explicitly edits it.
  Comments, key order, indentation, blank lines — all round-trip.
- Allow editing frontmatter as raw YAML at any time, even when a
  structured editor is also offered.
- Render frontmatter collapsed by default at the top of the document, with
  a one-click expand. Keep the prose start visible without scrolling past
  metadata.
- Treat frontmatter like a code block for input rules: no smart quotes,
  no auto-pair, no markdown autocorrect inside it.

### DON'T

- Reformat YAML on read or save. Do not strip comments. Do not realign
  values. Do not "prettify."
- Convert frontmatter line breaks into horizontal rules. The frontmatter
  fence is sacred.
- Render frontmatter as part of the prose content. It is metadata, not
  text.

---

## 9. Images and embeds

### DO

- On paste of an image, save the binary to disk relative to the document
  (or to a configured attachments path) and insert a markdown image
  reference in one transaction. Image insertion is not optional.
- Show a loading placeholder of the eventual image's dimensions, when
  known, so the line layout stabilizes before the image arrives.
- Support drag-resize of images via corner handles. Persist the chosen
  size in the source as width/height attributes on the image markup.
- Allow alt text to be edited via a property panel or an inline reveal
  when the cursor enters the image's source range.
- Snap drag-resize values to align with sibling images for tidy rows.

### DON'T

- Drop the image data on paste if no save location is configured. Always
  insert _something_ — a data URL fallback, a placeholder with a
  user-visible error, a temporary in-memory reference.
- Insert images as external links to system file paths. The reference
  must be relative to the document or to a vault root.
- Re-render every image on every keystroke. Cache rendered DOM by source.
- Block typing while an image is loading.

### Tradeoff: attachment location

Save-next-to-document is portable but messy as the corpus grows.
Save-to-central-folder is organized but breaks when the document moves.
Default to next-to-document, expose a configurable path, and warn before
moving a document if its attachments would break.

---

## 10. Mobile, touch, and small viewports

The mobile experience is the most underserved across the category.
Treat it as a primary target, not a port.

### DO

- Render touch targets at platform-recommended minimum sizes (44 pt iOS,
  48 dp Android) for checkboxes, list bullets, link glyphs, and code
  copy buttons.
- Provide a markdown-aware accessory bar above the soft keyboard for
  inline marks, headings, lists, and links. The bar reduces the most
  painful soft-keyboard friction in markdown editing.
- Auto-scroll to keep the caret visible above the soft keyboard, with
  no overshoot or oscillation.
- Preserve the cursor and scroll across keyboard show/hide, app
  background/foreground, slide-over re-entry, and orientation changes.
- Support standard system gestures (long-press to position cursor,
  double-tap to select word, two-finger drag for selection).
- On checkbox tap, toggle the checkbox without moving the cursor or
  scrolling the document.

### DON'T

- Reset the cursor to the document start when the keyboard appears.
- Stop the auto-scroll when the user's finger crosses an accessory bar.
- Place a cursor inside a hidden marker on tap. Tap-to-position must use
  visible glyphs as targets.
- Render selection handles inside rendered widgets — the selection is on
  the source, but the handles must align with what the user sees.
- Drop the keystroke on a soft-keyboard predictive insertion that
  overlaps with an inline marker reveal.

---

## 11. IME and composition

### DO

- Suspend decoration rebuilds while a composition is in progress
  (`view.composing === true` or platform equivalent). Resume on
  composition end.
- Preserve cursor and scroll across composition boundaries.
- Allow the IME's pre-edit text to render in its native style (typically
  underlined or boxed) without the editor inserting decorations on top of
  it.
- Test the editor with the platform IMEs that have known edge cases:
  CJK pinyin, Japanese hiragana, Korean hangul, on each supported
  platform.

### DON'T

- Apply input rules to characters inside an active composition. The
  composition is not a finished input.
- Convert smart-quote, em-dash, or marker auto-pair while the IME is
  active.
- Trigger autocomplete or slash menus on IME-pre-edit characters.
- Recompute the syntax tree mid-composition. Wait for composition end.

---

## 12. Performance and scale

### DO

- Recompute decorations only for the visible viewport on every change.
  Off-screen decorations recompute when they scroll into view.
- Reuse rendered widget DOM where the source has not changed (equality
  check on the widget's source).
- Defer expensive renders (math, diagrams, large code blocks) to idle
  callback or microtask. Show a same-dimension placeholder until ready.
- Profile typing latency at 1k, 10k, 100k character documents. The
  category cliff is around 2k–10k lines; that is the bar to clear.
- Debounce decoration rebuilds during sustained input (key repeat,
  paste of large content). 16ms is fine; 100ms is safe; 300ms is the
  ceiling before the user perceives lag.
- Lazy-load language packs, math renderers, diagram renderers, and other
  optional widgets. Default bundle should not include any of them.

### DON'T

- Re-parse the entire document on every keystroke. Use incremental
  parsing.
- Walk the full syntax tree to compute viewport decorations — bound the
  tree iteration to the visible range.
- Render N images / math blocks / diagrams synchronously when N > 10.
- Block typing on async work. Typing is sacred (see §1).
- Allow theme CSS or plugin CSS to introduce layout reflow on every
  keystroke. Decorations should be CSS-isolated where possible.

---

## 13. Input rules and autoformat

### DO

- Apply input rules only to freshly typed characters, never to pasted
  content.
- Provide single-keystroke undo of any input rule transformation
  (Cmd/Ctrl+Z immediately after the rule fires reverts the rule, not the
  original keystroke).
- Suppress all input rules inside code blocks, inline code, and
  frontmatter.
- Suppress smart quotes, em-dash, and marker auto-pair when the user has
  configured them off, globally and per-syntactic-context.
- Make every input rule individually toggleable. "Smart quotes" and
  "auto-pair" together produce conflicting transforms; users need to
  pick one.

### DON'T

- Auto-pair `**`, `*`, `` ` ``, `[`, `_`, etc. inside contexts where the
  marker is content (code blocks, inline code, math).
- Auto-link bare URLs without a visible undo affordance.
- Auto-capitalize the first character of a list item without a per-line
  opt-out.
- Convert filenames containing underscores into italic ranges. Filenames
  follow naming rules that conflict with markdown emphasis; leave them
  alone.
- Fire input rules during IME composition (see §11).

---

## 14. Undo and redo

### DO

- Maintain a single undo stack across mode switches, decoration rebuilds,
  and view transitions. Undo persists.
- Group atomic user-perceived edits (paste, input-rule firing, list
  continuation) into single undo entries.
- Undo input-rule transformations as a separate step from the keystroke
  that triggered them.
- Restore cursor and scroll position to where they were at the time of
  the undone edit.

### DON'T

- Reset the undo stack on mode toggle, file save, theme change, or focus
  loss.
- Make a single undo step span multiple unrelated user actions.
- Lose data on redo. If redo cannot reproduce the prior state, surface
  the failure rather than silently dropping.

---

## 15. Wikilinks, autocomplete, and slash commands

### DO

- Trigger an autocomplete dropdown on a defined trigger character
  (`[[`, `@`, `:`, `#`, `/`) only when the preceding character is
  whitespace, a list marker, or document start.
- Support arrow-key navigation, Enter to confirm, Escape to dismiss.
  The dropdown must not auto-confirm on first arrow press.
- Filter the dropdown by fuzzy match on subsequent typing.
- Render the trigger character as part of the source while the dropdown
  is open; remove it only on confirm if the convention requires.
- For renames of linked targets, update all incoming wikilinks
  transactionally and surface any link that could not be updated as a
  visible warning.

### DON'T

- Open an autocomplete inside a code block, inline code, math, or URL
  context.
- Open a slash menu on a literal `/` in a file path or regex. Suppress
  when the preceding character is non-whitespace.
- Confirm the first dropdown item on a mere arrow press — that is
  navigation, not selection.
- Silently create new notes when a user clicks a link that points
  nowhere. Surface "this link is broken" and offer creation as an
  explicit action.

---

## 16. Accessibility and keyboard navigation

### DO

- Make every editor function reachable from the keyboard alone, including
  block widget entry/exit, list operations, table cell navigation, and
  autocomplete.
- Expose semantic roles to assistive technology: headings as headings,
  lists as lists, tables as tables, links as links. The decoration layer
  must not strip semantics.
- Maintain visible focus indicators on all interactive widgets (copy
  buttons, embed controls, image resize handles).
- Test screen-reader output for the rendered view and source view both —
  rendered must read as prose, source as a code listing.

### DON'T

- Trap keyboard focus inside any widget without an Escape route.
- Rely on color alone to indicate state (active link, completed task,
  error). Pair color with a glyph or text affordance.
- Remove focus rings to satisfy aesthetic preferences. Customize them;
  do not delete them.

---

## 17. Theming and customization

### DO

- Expose decoration styles via CSS custom properties (`--silkdown-*`) so
  themes can override colors, weights, and spacing without touching
  layout.
- Document which properties are theme-safe (color, font weight, opacity)
  and which are layout-affecting (font size, line height, margins). The
  latter should be changed cautiously.
- Provide both a light and a dark default theme that meet WCAG AA
  contrast minimums.
- Ensure that switching themes preserves the cursor, scroll, decoration
  state, and undo stack.

### DON'T

- Allow theme CSS to alter properties that the decoration pipeline relies
  on for layout calculation (e.g., the rendered glyph width for a marker
  reveal).
- Reload the editor on theme change. Theme is presentation; editor state
  is content.

---

## Tradeoffs the editor must let users resolve

A handful of decisions have no universally correct answer. Ship a
default, expose the toggle, and document the tradeoff:

- **Reveal markers on cursor proximity** vs **always show source**.
  Default: reveal on proximity with zero layout shift. Toggle: always show.
- **Single-mode rendering** vs **separate edit/read modes**.
  Default: single mode. Toggle: dedicated read mode for distraction-free
  consumption, with cursor and scroll preserved across the toggle.
- **Source-faithful copy** vs **rendered-HTML copy**.
  Default: dual-payload clipboard. Override: explicit "copy as" commands.
- **Auto-renumber ordered lists** vs **preserve `1.` style**.
  Default: preserve. Toggle: normalize on save (off by default).
- **Save attachments next to document** vs **central folder**.
  Default: next to document. Configurable path.
- **Code block soft-wrap** vs **horizontal scroll**.
  Default: horizontal scroll. Per-block toggle exposed in the rendered
  view.
- **Hide frontmatter** vs **show as collapsed banner**.
  Default: collapsed banner at top. Toggle: hide entirely.

---

## Anti-patterns: the recurring failures

These behaviors are individually small and collectively fatal. Avoid all
of them:

- The cursor jumps to the top of the document on tap, focus, mode
  switch, or keyboard show.
- The block widget collapses to its source view when the cursor enters
  any cell or character within it.
- The marker reveal shifts surrounding text by a pixel.
- The find input auto-corrects what the user typed.
- The list item below the one being edited gets reformatted as a side
  effect.
- The frontmatter loses comments after a single round-trip.
- The pasted URL becomes an italicized run because the URL contains
  underscores.
- The code block's auto-pair fires inside a code block.
- The rendered table flickers to source view on every keystroke inside
  one of its cells.
- The autocomplete dropdown confirms the first item when the user presses
  the down arrow.
- The image disappears when the user clicks the wrong corner of the
  resize handle.
- The undo stack resets when the user opens a different note and returns.
- The mobile selection handle stops scrolling when it crosses the
  accessory bar.
- The IME composition produces duplicated characters when the cursor is
  inside a styled run.
- The widget render blocks typing for 200ms on every keystroke.
- The decoration recomputes the entire document on viewport scroll.

Any of these alone is enough to lose a user. A single instance of any of
them is the priority bug, regardless of the surrounding feature work.

---

## What "good" looks like

When the editor is doing its job:

- The user types and the source appears one character at a time, with
  zero perceptible latency, and the rendered view stays still.
- Markers fade in or out as the cursor enters and leaves a styled run,
  with no glyph below the cursor changing position.
- Block widgets render once and stay rendered. Editing them feels like
  editing inside the widget, not editing through it.
- Copy and paste round-trip across applications without the user
  thinking about it.
- The mobile keyboard appears, the cursor stays where it was, the
  document stays where it was, and the user resumes typing.
- A 50,000-line document opens, scrolls, and types as smoothly as a
  500-line one.
- Six months in, the user has not lost any frontmatter, any list
  numbering, any whitespace, any image, and has not noticed the editor
  doing anything they did not ask for.

That is the bar. Anything less is a regression on what users have
already learned to expect from the better implementations they have
tried.
