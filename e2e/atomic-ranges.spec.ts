import { test, expect, type Page } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__silkdown?.ready === true);
  await page.locator(".cm-content").click();
});

const getHead = (page: Page) =>
  page.evaluate(() => window.__silkdown.view.state.selection.main.head);

// On the active line silkdown reveals the source markers (the literal `**`
// characters), so cursor motion through that line must step character by
// character — atomicRanges should NOT swallow the revealed markers.
//
// Doc layout for both tests:
//   line 0: "abc**bold**def"   (length 14, offsets 0..13, ** at 3..4 and 9..10)
//   line 1: "end"

test("ArrowLeft steps through revealed ** markers on the active line one character at a time", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.__silkdown.setValue("abc**bold**def\nend");
    window.__silkdown.setCursor("abc**bold**def\n".length);
    window.__silkdown.view.focus();
  });

  // Move up to the formatted line and press End → cursor at line-end (14).
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("End");
  expect(await getHead(page), "after ArrowUp+End cursor should sit at end of formatted line").toBe(
    14,
  );

  // 3 ArrowLefts should land us between the closing ** and 'd' (offset 11).
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  expect(
    await getHead(page),
    "3 ArrowLefts from offset 14 should reach offset 11 (just inside the closing **)",
  ).toBe(11);

  // The line is active here, so the markers are revealed and editable —
  // ArrowLeft must step into the closing `*` instead of skipping the bold span.
  await page.keyboard.press("ArrowLeft");
  expect(
    await getHead(page),
    "ArrowLeft into a revealed marker should advance one character (not skip the whole **bold** span)",
  ).toBe(10);
});

test("ArrowRight steps through revealed ** markers on the active line one character at a time", async ({
  page,
}) => {
  await page.evaluate(() => {
    window.__silkdown.setValue("abc**bold**def\nend");
    window.__silkdown.setCursor("abc**bold**def\n".length);
    window.__silkdown.view.focus();
  });

  // Move up to the formatted line and Home → offset 0.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Home");
  expect(await getHead(page), "after ArrowUp+Home cursor should be at line start (offset 0)").toBe(
    0,
  );

  // 3 ArrowRights → offset 3 (just before the opening `**`).
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  expect(
    await getHead(page),
    "3 ArrowRights from offset 0 should reach offset 3 (just before the opening **)",
  ).toBe(3);

  // ArrowRight again must move into the visible `*` (offset 4) instead of
  // skipping the whole formatted range.
  await page.keyboard.press("ArrowRight");
  expect(
    await getHead(page),
    "ArrowRight into a revealed marker should advance one character (not skip into 'bold')",
  ).toBe(4);
});
