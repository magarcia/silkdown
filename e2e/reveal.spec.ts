import { test, expect, type Page } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__silkdown?.ready === true);
});

const setValue = (page: Page, value: string) =>
  page.evaluate((v: string) => window.__silkdown.setValue(v), value);

const setCursor = (page: Page, offset: number) =>
  page.evaluate((o: number) => window.__silkdown.setCursor(o), offset);

test("hides the ** markers when the cursor is on a different line", async ({ page }) => {
  await setValue(page, "hello\n**world**\ndone");
  await setCursor(page, 0);

  const text = await page.locator(".cm-content").innerText();
  expect(text, "the styled word should still be visible").toContain("world");
  expect(text, "** markers should be hidden when the cursor is off-line").not.toContain("**");
});

test("reveals the ** markers when the cursor moves onto the bold line", async ({ page }) => {
  await setValue(page, "hello\n**world**\ndone");
  await setCursor(page, "hello\n**w".length);

  const text = await page.locator(".cm-content").innerText();
  expect(text).toContain("**world**");
});

test("tags revealed ** markers with the muted .sd-mark class (one per marker)", async ({
  page,
}) => {
  await setValue(page, "**hello**");
  await setCursor(page, 4);
  await expect(
    page.locator(".sd-mark"),
    "expected exactly two .sd-mark spans (opening and closing **)",
  ).toHaveCount(2);
});

test("hides the leading # marker on a heading line when the cursor is on a different line", async ({
  page,
}) => {
  await setValue(page, "# Hello\nWorld");
  await setCursor(page, "# Hello\n".length);

  const heading = page.locator(".sd-h1");
  await expect(heading).toBeVisible();
  await expect(heading).toContainText("Hello");
  // The "# " marker is replaced by an empty widget, so the visible text begins with "H".
  const text = await heading.innerText();
  expect(
    text.trimStart().startsWith("Hello"),
    "after trimming whitespace, visible heading text should start with 'Hello' (no leading '#')",
  ).toBeTruthy();
});

test("reveals the leading # marker when the cursor moves onto the heading line", async ({
  page,
}) => {
  await setValue(page, "# Hello\nWorld");
  await setCursor(page, 2); // inside "Hello"

  const heading = page.locator(".sd-h1");
  await expect(heading).toContainText("# Hello");
});

test("hides the link URL portion when the cursor is on a different line from the link", async ({
  page,
}) => {
  await setValue(page, "before\n[Anthropic](https://anthropic.com)\nafter");
  await setCursor(page, 0);

  expect(
    await page.locator(".cm-content").innerText(),
    "URL should be hidden when the cursor is off the link line",
  ).not.toContain("https://anthropic.com");
});

test("reveals the link URL when the cursor moves onto the link line", async ({ page }) => {
  await setValue(page, "before\n[Anthropic](https://anthropic.com)\nafter");
  await setCursor(page, "before\n[Anthropic](https://".length);

  expect(await page.locator(".cm-content").innerText()).toContain("https://anthropic.com");
});

test("renders an image widget (<img.sd-image-widget>) with src+alt when the cursor is off the image line", async ({
  page,
}) => {
  await setValue(page, "intro\n![logo](https://example.com/logo.png)\nafter");
  await setCursor(page, 0);

  const img = page.locator("img.sd-image-widget");
  await expect(img).toBeVisible();
  await expect(img, "src must mirror the markdown URL").toHaveAttribute(
    "src",
    "https://example.com/logo.png",
  );
  await expect(img, "alt must mirror the markdown alt text").toHaveAttribute("alt", "logo");
});

test("replaces --- source with a .sd-hr-rendered placeholder when the cursor is off the rule line", async ({
  page,
}) => {
  await setValue(page, "before\n\n---\n\nafter");
  await setCursor(page, 0);

  await expect(page.locator(".sd-hr-rendered")).toBeVisible();
  expect(
    await page.locator(".cm-content").innerText(),
    "literal --- should not be visible when the placeholder is shown",
  ).not.toContain("---");
});

test("reveals the --- source when the cursor moves onto the rule line", async ({ page }) => {
  await setValue(page, "before\n\n---\n\nafter");
  await setCursor(page, "before\n\n--".length);

  expect(await page.locator(".cm-content").innerText()).toContain("---");
});
