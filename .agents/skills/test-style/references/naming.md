# Test naming

## 1. Names describe behaviour, in full sentences

Pattern: **`<does X> when <Y>`** or **`<remains Y> after <Z>`** or **`<does
not X> when <Y>`**. The reader should not need to open the body to understand
what is being verified.

```ts
// Good
it("hides the > marker when the cursor is on a different line from the blockquote", () => {});
it("does not dispatch when ref.setValue() is called with the doc's current value", () => {});
it("preserves the same EditorView instance when only the `value` prop changes", () => {});

// Bad
it("blockquote works", () => {});       // says nothing
it("renders correctly", () => {});       // says nothing
it("test prop sync", () => {});          // names what is exercised, not what is asserted
it("setValue", () => {});                // names the function, not the contract
```

The read-aloud check: a contributor with no context can read just the `it()`
line and predict the assertions.

## 2. One behaviour per test — split compound names

If you find yourself writing `"wraps and unwraps italic"` or `"hides * for
italic and reveals on the same line"`, that is two tests. Split them. The
cost is 5 extra lines; the gain is that one failing case in CI tells you
exactly which half broke.

```ts
// Bad
it("Mod+I wraps and unwraps italic", () => { /* ... two scenarios ... */ });

// Good
it("Mod+I wraps the current selection in single * markers", () => { /* ... */ });
it("Mod+I unwraps the surrounding *italic* span when the cursor is inside it", () => { /* ... */ });
```

Exception: a single behaviour with a tightly-coupled invariant ("inserts
paired markers **and** centers the cursor between them") is one test — but
call out both halves in the name.

## 3. Group with describe blocks named for the behaviour area

Two-level naming reads well in CI output: `describe("blockquote reveal")` →
`it("hides the > marker when ...")`. Avoid `describe("tests")` or
`describe(componentNameOnly)`.

```ts
describe("inline reveal — bold (StrongEmphasis)", () => { /* ... */ });
describe("inline reveal — italic (Emphasis)", () => { /* ... */ });
describe("link click handler (Mod+click opens in new tab)", () => { /* ... */ });
```

If a `describe` accumulates unrelated `it`s, split it.

## Forbidden patterns (review-stoppers)

- `it("should ...")` — drop the "should".
- `it("test ...")`, `it("works")`, `it("renders correctly")`, `it("properly")`.
- Compound names joined with `and`/`,`: `"wraps and unwraps"`, `"renders header, body, and footer"`.
- Bare API names: `it("setValue")`, `it("decorateLink")`.
- `expect(true).toBe(true)` placeholder assertions.
- Bare `console.log` left in test bodies.

## Vocabulary

Use the actual public-API node names (`StrongEmphasis`, `Emphasis`,
`InlineCode`, `HeaderMark`, `LinkMark`, `FencedCode`, `atomicRanges`,
`.sd-link`, `.sd-mark`, `.sd-task-checkbox`, etc.) instead of paraphrasing.
A test name that uses the same words as the source is greppable.
