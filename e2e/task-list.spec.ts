import { test, expect } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__silkdown?.ready === true);
  await page.locator(".cm-content").click();
});

test("clicking an unchecked task checkbox flips '- [ ]' to '- [x]' in the source", async ({
  page,
}) => {
  await page.evaluate(() => window.__silkdown.setValue("- [ ] open\n- [x] done\n"));

  const first = page.locator(".sd-task-checkbox").first();
  await expect(first, "the first task should start unchecked").not.toBeChecked();

  await first.click();

  const value = await page.evaluate(() => window.__silkdown.getValue());
  expect(value, "clicking the checkbox should flip the source from '[ ]' to '[x]'").toBe(
    "- [x] open\n- [x] done\n",
  );
});
