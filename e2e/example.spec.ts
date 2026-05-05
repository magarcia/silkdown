import { test, expect } from "./fixtures";

test.use({ baseURL: "http://localhost:5173" });

test.describe("examples/vite-react", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(
      page.locator(".cm-content"),
      "the example app should mount a CodeMirror editor (.cm-content)",
    ).toBeVisible();
  });

  test("renders the seeded markdown document (text from the bundled seed.md is visible)", async ({
    page,
  }) => {
    await expect(page.locator(".cm-content")).toContainText("How to read a paper");
  });

  test("hides the ** markers around an *italic phrase* when no cursor is on that line", async ({
    page,
  }) => {
    const text = await page.locator(".cm-content").innerText();
    expect(text, "the styled phrase should still be visible").toContain("only half clear");
    expect(text, "the * markers should be hidden when the cursor is off-line").not.toContain(
      "*only half clear*",
    );
  });

  test("renders task-list checkboxes once their lines are scrolled into view", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const checkboxes = page.locator(".sd-task-checkbox");
    await expect(checkboxes.first()).toBeVisible();
    expect(
      await checkboxes.count(),
      "seed doc has at least two task-list lines",
    ).toBeGreaterThanOrEqual(2);
  });

  test("renders the seeded image as <img.sd-image-widget> once its line is scrolled into view", async ({
    page,
  }) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.locator("img.sd-image-widget")).toBeVisible();
  });

  test("renders a horizontal rule line as .sd-hr-rendered once its position is scrolled into view", async ({
    page,
  }) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await expect(page.locator(".sd-hr-rendered").first()).toBeVisible();
  });

  test("propagates new typed text into the source-mirror panel when 'Show source' is toggled on", async ({
    page,
  }) => {
    await page.getByRole("button", { name: /show source/i }).click();
    const source = page.locator(".source");
    await expect(source).toBeVisible();
    const before = (await source.textContent()) ?? "";

    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.type("\n\nfresh paragraph from the test");

    const after = (await source.textContent()) ?? "";
    expect(after, "newly-typed text should appear in the source mirror").toContain(
      "fresh paragraph from the test",
    );
    expect(after, "the source content should change after typing").not.toBe(before);
  });

  test("cycles the wrapper's theme- class through light → dark → custom on each Theme-button click", async ({
    page,
  }) => {
    const wrapper = page.locator(".app");
    await expect(wrapper, "initial theme should be light").toHaveClass(/theme-light/);

    await page.getByRole("button", { name: /theme/i }).click();
    await expect(wrapper, "first click should switch to dark").toHaveClass(/theme-dark/);

    await page.getByRole("button", { name: /theme/i }).click();
    await expect(wrapper, "second click should switch to custom").toHaveClass(/theme-custom/);
  });
});
