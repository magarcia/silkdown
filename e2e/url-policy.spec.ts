import { test, expect, type Page } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__silkdown?.ready === true);
});

const setValue = (page: Page, value: string) =>
  page.evaluate((v: string) => window.__silkdown.setValue(v), value);

test.describe("default URL policy in a real browser", () => {
  test("renders a https:// link as a clickable .sd-link with the URL hidden off-line", async ({
    page,
  }) => {
    await setValue(page, "before\n[ok](https://example.com)\nafter");
    await page.evaluate(() => window.__silkdown.setCursor(0));
    await expect(page.locator(".sd-link")).toBeVisible();
    expect(await page.locator(".cm-content").innerText()).not.toContain("https://example.com");
  });

  test("renders a relative path as a clickable .sd-link", async ({ page }) => {
    await setValue(page, "before\n[doc](/docs/intro)\nafter");
    await page.evaluate(() => window.__silkdown.setCursor(0));
    await expect(page.locator(".sd-link[data-href='/docs/intro']")).toBeVisible();
  });

  test("rejects a javascript: URL: no .sd-link is rendered for the link", async ({ page }) => {
    await setValue(page, "before\n[bad](javascript:alert(1))\nafter");
    await page.evaluate(() => window.__silkdown.setCursor(0));
    expect(await page.locator(".sd-link").count()).toBe(0);
  });

  test("rejects a mailto: URL: no .sd-link is rendered for the link", async ({ page }) => {
    await setValue(page, "before\n[mail](mailto:nobody@example.com)\nafter");
    await page.evaluate(() => window.__silkdown.setCursor(0));
    expect(await page.locator(".sd-link").count()).toBe(0);
  });

  test("renders an image whose src is a data:image/* URL", async ({ page }) => {
    const tinyPng =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQMAAAAl21bKAAAAA1BMVEX///+nxBvIAAAACklEQVQI12NgAAAAAgAB4iG8MwAAAABJRU5ErkJggg==";
    await setValue(page, `before\n![dot](${tinyPng})\nafter`);
    await page.evaluate(() => window.__silkdown.setCursor(0));
    await expect(page.locator("img.sd-image-widget")).toBeVisible();
  });

  test("rejects an image whose src is a data:text/html URL (no widget rendered)", async ({
    page,
  }) => {
    await setValue(page, "before\n![bad](data:text/html,<script>alert(1)</script>)\nafter");
    await page.evaluate(() => window.__silkdown.setCursor(0));
    expect(await page.locator("img.sd-image-widget").count()).toBe(0);
  });
});
