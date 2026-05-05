# Test structure

## 1. Name magic offsets

`view.dispatch({ selection: { anchor: 4 } })` — what's at offset 4? Pull it
from the doc itself or name the constant.

```ts
// Bad
view.dispatch({ selection: { anchor: 4 } });

// Good
const insideHello = "# H".length; // 3 chars + trailing space
view.dispatch({ selection: { anchor: insideHello } });

// Or:
const cursorOnLine2 = EditorSelection.single(text.indexOf("body"));
```

This is also where the **why** of the test goes: a future reader sees
`cursorOnLine2` and knows what scenario you're checking.

## 2. Clean up resources in `afterEach`

- Mounting an `EditorView` → `view.destroy()` in `afterEach`.
- Stubbing a global (`window.open`, `Date.now`, `fetch`) → restore it in
  `afterEach`.
- Mounting React (testing-library) → `cleanup()` in `afterEach`.

A leaked `EditorView` corrupts `document.body` for the next test. A leaked
`window.open` stub bleeds into other specs and creates spooky failures.

## 3. e2e: assertions at every meaningful intermediate state

Playwright tests are slower and harder to debug when they fail.

- Names describe browser-observable behaviour: `"hides the link URL when the
  cursor is on a different line from the link"`, not `"link reveal test"`.
- Multi-step keyboard sequences get an assertion (with a message) at each
  meaningful intermediate state — not just a final check at the end. If
  `ArrowLeft` should land at offset 11 and the test fails, the message should
  pin which arrow press broke things.
- Window stubs (`window.open`, `window.__opened`) are restored before the
  test returns and tagged `harness-only` in their `@ts-expect-error`
  comments.

```ts
// Good: each press has its own expect with offset arithmetic explained.
await page.keyboard.press("ArrowLeft");
await page.keyboard.press("ArrowLeft");
await page.keyboard.press("ArrowLeft");
expect(
  await getHead(page),
  "3 ArrowLefts from offset 14 should reach offset 11 (just inside the closing **)",
).toBe(11);
```

## 4. Don't mock collaborators in unit tests

Repo tests are integration-style ("social unit tests"): mount the real
`EditorView` with the real silkdown extension. Mocks are reserved for browser
APIs (`window.open`) and external IO. **Do not mock `@codemirror/*` or
`@silkdown/core` collaborators** — those mocks will drift from the real
behaviour and stop catching regressions.
