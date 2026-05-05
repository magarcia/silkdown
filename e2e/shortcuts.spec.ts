import { test, expect, type Page } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__silkdown?.ready === true);
  await page.locator(".cm-content").click();
});

async function setValueAndSelect(page: Page, value: string, anchor: number, head: number) {
  await page.evaluate(
    (args: { value: string; anchor: number; head: number }) => {
      window.__silkdown.setValue(args.value);
      window.__silkdown.view.dispatch({
        selection: { anchor: args.anchor, head: args.head },
      });
      window.__silkdown.view.focus();
    },
    { value, anchor, head },
  );
}

const getValue = (page: Page) => page.evaluate(() => window.__silkdown.getValue());
const getHead = (page: Page) =>
  page.evaluate(() => window.__silkdown.view.state.selection.main.head);

test("Mod+B wraps a non-empty selection of plain text in ** markers", async ({ page }) => {
  await setValueAndSelect(page, "hello", 0, 5);
  await page.keyboard.press("ControlOrMeta+b");
  expect(await getValue(page)).toBe("**hello**");
});

test("Mod+B unwraps an existing **bold** when the selection covers the bold word", async ({
  page,
}) => {
  await setValueAndSelect(page, "**hello**", 2, 7);
  await page.keyboard.press("ControlOrMeta+b");
  expect(await getValue(page)).toBe("hello");
});

test("Mod+B unwraps the surrounding **bold** when the cursor is inside it (no selection)", async ({
  page,
}) => {
  await setValueAndSelect(page, "**hello**", 4, 4);
  await page.keyboard.press("ControlOrMeta+b");
  expect(await getValue(page)).toBe("hello");
});

test("Mod+B expands a cursor inside a plain word to wrap the whole word in **", async ({
  page,
}) => {
  await setValueAndSelect(page, "hello world", 7, 7);
  await page.keyboard.press("ControlOrMeta+b");
  expect(await getValue(page)).toBe("hello **world**");
});

test("Mod+B on whitespace inserts paired ** markers and centers the cursor between them", async ({
  page,
}) => {
  await setValueAndSelect(page, "hello  world", 6, 6);
  await page.keyboard.press("ControlOrMeta+b");
  expect(await getValue(page), "expected paired markers around an empty span").toBe(
    "hello **** world",
  );
  expect(
    await getHead(page),
    "cursor should land between the two pairs (offset 8 = after the opening **)",
  ).toBe(8);

  await page.keyboard.type("new");
  expect(await getValue(page), "typing should fill the empty span between the markers").toBe(
    "hello **new** world",
  );
});

test("Mod+I wraps a non-empty selection of plain text in single * markers", async ({ page }) => {
  await setValueAndSelect(page, "hello", 0, 5);
  await page.keyboard.press("ControlOrMeta+i");
  expect(await getValue(page)).toBe("*hello*");
});

test("Mod+I unwraps an existing *italic* when the selection covers the italic word", async ({
  page,
}) => {
  await setValueAndSelect(page, "*hello*", 1, 6);
  await page.keyboard.press("ControlOrMeta+i");
  expect(await getValue(page)).toBe("hello");
});

test("Mod+` wraps a non-empty selection of plain text in backticks", async ({ page }) => {
  await setValueAndSelect(page, "code", 0, 4);
  await page.keyboard.press("ControlOrMeta+`");
  expect(await getValue(page)).toBe("`code`");
});

test("Mod+` unwraps an existing `code` span when the selection covers it", async ({ page }) => {
  await setValueAndSelect(page, "`code`", 1, 5);
  await page.keyboard.press("ControlOrMeta+`");
  expect(await getValue(page)).toBe("code");
});

test("Enter inside a bullet-list item starts a new '- ' line and continues the list", async ({
  page,
}) => {
  await setValueAndSelect(page, "- one", 5, 5);
  await page.keyboard.press("Enter");
  await page.keyboard.type("two");
  expect(await getValue(page)).toBe("- one\n- two");
});

test("Mod+Z undoes a Mod+B wrap as a single hop (silkdown's own history extension)", async ({
  page,
}) => {
  await page.locator(".cm-content").focus();
  await page.evaluate(() => window.__silkdown.setValue(""));

  await page.keyboard.type("hello");
  expect(await getValue(page), "after typing").toBe("hello");

  await page.evaluate(() => {
    window.__silkdown.view.dispatch({ selection: { anchor: 0, head: 5 } });
  });
  await page.keyboard.press("ControlOrMeta+b");
  expect(await getValue(page), "after Mod+B wrap").toBe("**hello**");

  await page.keyboard.press("ControlOrMeta+z");
  expect(await getValue(page), "after Mod+Z undo").toBe("hello");
});
