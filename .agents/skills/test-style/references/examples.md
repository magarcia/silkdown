# Canonical examples

Four shapes cover ~95% of tests in this repo.

## Example A — pure-logic util test (URL policy / parser / pure helper)

`describe` groups parallel cases (accepted / rejected / edge). One `it` per
input shape. Failure messages only when the literal value (`null`, `true`,
`undefined`) doesn't communicate intent on its own.

```ts
import { describe, it, expect } from "vitest";
import { defaultUrlPolicy } from "../../src/url.js";

describe("defaultUrlPolicy — accepted schemes", () => {
  it("returns https:// URLs unchanged, including query strings", () => {
    expect(defaultUrlPolicy("https://example.com/x?y=1")).toBe("https://example.com/x?y=1");
  });

  it("accepts data:image/* URLs (used for inline image rendering)", () => {
    const url = "data:image/png;base64,iVBORw0KGgo=";
    expect(defaultUrlPolicy(url)).toBe(url);
  });
});

describe("defaultUrlPolicy — rejected schemes (XSS surface)", () => {
  it("rejects mixed-case javascript: URLs (case-insensitive scheme match)", () => {
    expect(defaultUrlPolicy("JaVaScRiPt:alert(1)")).toBeNull();
  });

  it("rejects non-image data: URLs (e.g. data:text/html)", () => {
    expect(defaultUrlPolicy("data:text/html,<script>alert(1)</script>")).toBeNull();
  });
});
```

Why it's idiomatic: each `it` documents one rule of the policy. The
`describe` names tell a reader which side of the contract failed without
opening the body.

## Example B — integration test with a real EditorView (decoration / widget)

Mount through the public extension. Drive state via `view.dispatch`. Assert
preconditions with `assert(...)` so a missing fixture fails loudly, not
silently. `view.destroy()` in `afterEach`. Magic offsets are computed from
the doc string itself.

```ts
import { describe, it, expect, beforeEach, afterEach, assert } from "vitest";
import { EditorView } from "@codemirror/view";
import { mountSilkdown } from "../support/editor.js";

describe("link rendering", () => {
  let view: EditorView | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    view?.destroy();
    view = null;
  });

  it("hides the URL portion and renders the label as a clickable .sd-link when the cursor is off the line", () => {
    view = mountSilkdown("hello\n[Anthropic](https://anthropic.com)\nworld");
    view.dispatch({ selection: { anchor: 0 } });

    const text = view.dom.textContent ?? "";
    expect(text, "label should be visible").toContain("Anthropic");
    expect(text, "URL should be hidden off-line").not.toContain("https://anthropic.com");

    const link = view.dom.querySelector<HTMLElement>(".sd-link");
    assert(link, ".sd-link should be present for an off-line link");
    expect(link.getAttribute("data-href")).toBe("https://anthropic.com");
  });
});
```

Why it's idiomatic:

- `assert(link, "...")` narrows the type *and* fails with a fixture-pointing
  message — no `if (!link) return;` silent pass, no `link?.getAttribute(...)`
  drill-through.
- The `text` variable lets a single failure (e.g. "URL leaked") attach to the
  one specific assertion it concerns.
- `mountSilkdown` exercises the full extension. No mocks of `@codemirror/*`
  or internal collaborators.

## Example C — React component test (view-stability invariant)

One `it` per invariant. The test name is the invariant in plain English. Use
`assert` to capture the initial view, then verify identity is preserved.

```tsx
import { describe, it, expect, beforeEach, afterEach, assert } from "vitest";
import { createRef } from "react";
import { render, cleanup } from "@testing-library/react";
import { SilkdownEditor, type SilkdownHandle } from "../src/index.js";

describe("<SilkdownEditor> view stability across rerenders", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });
  afterEach(() => {
    cleanup();
  });

  it("preserves the same EditorView instance when only the `value` prop changes", () => {
    const ref = createRef<SilkdownHandle>();
    const { rerender } = render(<SilkdownEditor ref={ref} value="first" />);
    const initialView = ref.current?.view;
    assert(initialView, "view should be available after the first render");

    rerender(<SilkdownEditor ref={ref} value="second" />);

    expect(
      ref.current?.view,
      "rerendering with a new `value` must NOT recreate the EditorView — that would wipe cursor/undo/scroll state",
    ).toBe(initialView);
    expect(ref.current?.getValue(), "doc should sync to the new prop value").toBe("second");
  });
});
```

Why it's idiomatic:

- The "must NOT recreate" message captures the *contract* (what would break
  for users) — not just "expected EditorView A to be EditorView B".
- One invariant per `it` — `value` change, `onChange` identity change,
  `options` change, `extensions` change each get their own test.

## Example D — Playwright e2e with intermediate-state assertions

Each meaningful step in a keyboard sequence gets its own `expect` with a
message that pins which press broke things. Globals (`window.open`) are
stubbed inside the test and restored before it returns.

```ts
import { test, expect, type Page } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__silkdown?.ready === true);
  await page.locator(".cm-content").click();
});

const getHead = (page: Page) =>
  page.evaluate(() => window.__silkdown.view.state.selection.main.head);

test("ArrowLeft steps through revealed ** markers on the active line one character at a time", async ({
  page,
}) => {
  // Doc layout:
  //   line 0: "abc**bold**def"   (** at 3..4 and 9..10, length 14)
  //   line 1: "end"
  await page.evaluate(() => {
    window.__silkdown.setValue("abc**bold**def\nend");
    window.__silkdown.setCursor("abc**bold**def\n".length);
    window.__silkdown.view.focus();
  });

  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("End");
  expect(await getHead(page), "after ArrowUp+End cursor should sit at end of formatted line").toBe(14);

  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  expect(
    await getHead(page),
    "3 ArrowLefts from offset 14 should reach offset 11 (just inside the closing **)",
  ).toBe(11);

  await page.keyboard.press("ArrowLeft");
  expect(
    await getHead(page),
    "ArrowLeft into a revealed marker should advance one character (not skip the whole **bold** span)",
  ).toBe(10);
});
```

Why it's idiomatic:

- The test fails *at the press that broke* and the message names the offset
  arithmetic — no need to re-derive the doc layout from scratch when
  triaging.
- The doc-layout comment uses the actual offsets, so the messages and the
  comment stay in sync.
- The same shape applies to a stubbed `window.open`: stub inside the test or
  in `beforeEach`, restore in `afterEach`, and `expect(opened).toEqual([...])`
  the recorded calls.
