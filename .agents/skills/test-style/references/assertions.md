# Assertion clarity

When a test fails in CI, the message must point at the behaviour that broke,
not at "expected `true` to be `false`".

## 1. Use second-arg messages on non-self-explanatory assertions

Vitest and Playwright both accept a custom message as the **second argument**
to `expect()`. Use it whenever:

- the same assertion shape appears multiple times in one test (`toContain` /
  `not.toContain` chains, multiple `toBe`s);
- the literal value being compared (`true`, `null`, a number) does not
  communicate intent on its own;
- a failure here would otherwise show only a CodeMirror DOM dump or a long
  string diff.

```ts
// Failure: "expected ... to contain '**bold**'" — fine, the value tells the story.
expect(text).toContain("**bold**");

// Failure: "expected ... not to contain '**'" — message clarifies the intent.
expect(text, "** markers should be hidden when the cursor is off-line").not.toContain("**");

// Two `toBe(8)` calls in the same file would be ambiguous — message disambiguates.
expect(
  view.state.selection.main.head,
  "cursor should land between the two pairs of markers (offset 8 = after the opening **)",
).toBe(8);
```

In Playwright, the message also goes on locator-style `expect`s:

```ts
await expect(
  page.locator(".sd-link"),
  "expected exactly two .sd-mark spans (opening and closing **)",
).toHaveCount(2);
```

## 2. `assert(value, "msg")` over `if (!value) return;`

`if (!value) return;` was a TypeScript-narrowing crutch. It silently passes
the test when the precondition fails. Vitest exposes `assert` (re-exported
from chai-style) — it throws with your message and lets the test author drill
in afterwards without optional chains.

```ts
import { describe, it, expect, assert } from "vitest";

// Bad: silent pass if the checkbox is missing.
const cb = view.dom.querySelector<HTMLInputElement>(".sd-task-checkbox");
expect(cb).not.toBeNull();
if (!cb) return;
cb.click();

// Good: explicit failure message, narrowed for the rest of the test.
const cb = view.dom.querySelector<HTMLInputElement>(".sd-task-checkbox");
assert(cb, "task list should have rendered a checkbox widget");
cb.click();
```

## 3. Don't drill through optional chains in the assertion target

`expect(link?.getAttribute("data-href")).toBe("...")` compares `undefined` to
a string when `link` is `null` — the failure message hides the root cause
(link missing). Assert the precondition first, then drill in directly:

```ts
// Bad
expect(link?.getAttribute("data-href")).toBe("https://anthropic.com");

// Good
assert(link, ".sd-link should be rendered for this off-line link");
expect(link.getAttribute("data-href")).toBe("https://anthropic.com");
```

## 4. `expect.soft` for co-equal independent assertions

When a test legitimately checks several independent properties of the same
fixture (an `<img>` widget's `src`, `alt`, `class`), `expect.soft` reports all
failures on a single CI run instead of stopping at the first.

```ts
const img = view.dom.querySelector<HTMLImageElement>("img.sd-image-widget");
assert(img, "image widget should be present off-line");
expect.soft(img.alt, "alt should mirror the markdown alt text").toBe("logo");
expect.soft(img.src, "src should be the policy-accepted URL").toBe("https://example.com/logo.png");
expect.soft(img.className).toContain("sd-image-widget");
```

Use sparingly — only worth the noise when the assertions are co-equal aspects
of one decoration.

## 5. Fail loudly on fixture problems

When a test sets up state via a mount helper, `findNode`, or the e2e harness,
treat fixture problems as **test infrastructure bugs**, not silent passes:

- `findNode(top, "ATXHeading1")` returning `null` → `assert(node, "fixture
  should parse '# H' to an ATXHeading1")`.
- `view.dom.querySelector(".cm-content")` returning `null` in e2e → assert
  with a message that points at the harness, not the assertion.

Failure messages should distinguish "the system under test is wrong" from
"the fixture didn't load what we thought it would".
