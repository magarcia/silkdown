import { test, expect, type Page } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__silkdown?.ready === true);
});

const setValue = (page: Page, value: string) =>
  page.evaluate((v: string) => window.__silkdown.setValue(v), value);

const setCursor = (page: Page, offset: number) =>
  page.evaluate((o: number) => window.__silkdown.setCursor(o), offset);

test.describe("heading levels (1..6)", () => {
  test("applies the matching .sd-h{n} line class for every ATX heading level from h1 through h6", async ({
    page,
  }) => {
    await setValue(page, "# h1\n## h2\n### h3\n#### h4\n##### h5\n###### h6\n");
    await setCursor(page, 0);
    for (const level of [1, 2, 3, 4, 5, 6] as const) {
      await expect(
        page.locator(`.sd-h${level}`),
        `expected .sd-h${level} for the level-${level} heading`,
      ).toBeVisible();
    }
  });
});

test.describe("blockquote without a trailing space", () => {
  test("hides the > marker for '>tight' (no space after >) when the cursor is off-line", async ({
    page,
  }) => {
    await setValue(page, "intro\n>tight\nafter");
    await setCursor(page, 0);

    const text = await page.locator(".cm-content").innerText();
    expect(text, "the quoted content should still be visible").toContain("tight");
    expect(text, "the > marker should be hidden even without a trailing space").not.toContain(
      ">tight",
    );
  });
});

test.describe("fence without a closing marker", () => {
  test("applies .sd-code-block to lines of an unclosed ```js fence (parser is lenient about the close)", async ({
    page,
  }) => {
    await setValue(page, "before\n```js\nconst x = 1;\nconsole.log(x);\n");
    await setCursor(page, 0);
    await expect(page.locator(".sd-code-block").first()).toBeVisible();
  });
});

test.describe("reference-style links", () => {
  test("renders a shortcut [label] reference as .sd-link with data-href from its [label]: url definition", async ({
    page,
  }) => {
    await setValue(page, "Open [docs] for the API.\n\n[docs]: https://example.com/docs\n");
    await setCursor(page, 0);

    await expect(page.locator(".sd-link[data-href='https://example.com/docs']")).toBeVisible();
    expect(
      await page.locator(".cm-content").innerText(),
      "the [docs]: definition line should be hidden when the cursor is off it",
    ).not.toContain("[docs]:");
  });

  test("renders a full-form [text][label] reference as .sd-link with data-href from its [label]: url definition", async ({
    page,
  }) => {
    await setValue(page, "See [GitHub][gh] for source.\n\n[gh]: https://github.com\n");
    await setCursor(page, 0);
    await expect(page.locator(".sd-link[data-href='https://github.com']")).toBeVisible();
  });

  test("does not render a .sd-link for an unresolved [missing] reference (no matching definition)", async ({
    page,
  }) => {
    await setValue(page, "dangling [missing] here.\n\n[unrelated]: https://example.com\n");
    await setCursor(page, 0);
    expect(await page.locator(".sd-link").count()).toBe(0);
  });
});

test.describe("autolinks and bare URLs", () => {
  test("renders an angle-bracket autolink (<https://...>) as a clickable .sd-link", async ({
    page,
  }) => {
    await setValue(page, "Visit <https://example.com> please.\n");
    await setCursor(page, 0);
    await expect(page.locator(".sd-link[data-href='https://example.com']")).toBeVisible();
  });

  test("renders a bare https:// URL in prose as a clickable .sd-link (GFM extended autolink)", async ({
    page,
  }) => {
    await setValue(page, "Visit https://example.com please.\n");
    await setCursor(page, 0);
    await expect(page.locator(".sd-link[data-href='https://example.com']")).toBeVisible();
  });
});

test.describe("link click handler in a real browser", () => {
  test("Meta+click on a .sd-link calls window.open with the URL, target=_blank, and noopener,noreferrer", async ({
    page,
  }) => {
    await setValue(page, "before\n[Anthropic](https://anthropic.com)\nafter");
    await setCursor(page, 0);

    await page.evaluate(() => {
      // @ts-expect-error harness-only test hook
      window.__opened = [];
      const original = window.open;
      window.open = (url, target, features) => {
        // @ts-expect-error harness-only test hook
        window.__opened.push({
          url: String(url ?? ""),
          target: target ?? "",
          features: features ?? "",
        });
        return null;
      };
      // @ts-expect-error harness-only test hook
      window.__restoreOpen = () => {
        window.open = original;
      };
    });

    const link = page.locator(".sd-link").first();
    await expect(link).toBeVisible();
    await link.click({ modifiers: ["Meta"] });

    const opened = await page.evaluate(() => {
      // @ts-expect-error harness-only test hook
      const list = window.__opened;
      // @ts-expect-error harness-only test hook
      window.__restoreOpen?.();
      return list;
    });
    expect(opened).toEqual([
      { url: "https://anthropic.com", target: "_blank", features: "noopener,noreferrer" },
    ]);
  });
});
