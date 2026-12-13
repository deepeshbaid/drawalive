import { test, expect } from "@playwright/test";
test("learning guide follows the current hero, opens each game and preserves a round on return", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const example = () =>
    page.locator("#littleHero").evaluate((c) => c.toDataURL());
  const initial = await example();
  await page.click("#shuffle");
  expect(await example()).not.toBe(initial);
  await page.click("#why");
  await expect(page.locator("#learning")).toBeFocused();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(360);
  for (const id of ["hop", "times", "maze", "pairs", "run"]) {
    await page.click('[data-try="' + id + '"]');
    const tab = page.locator('[data-game="' + id + '"]');
    await expect(tab).toBeFocused();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(tab).toBeInViewport();
    if (id === "hop") {
      await page.click("#hint");
      await page.click("#why");
      await page.click('[data-try="hop"]');
      await expect(page.locator(".model")).toBeVisible();
    }
  }
  await page.click("#go");
  await expect(page.locator("#clock")).toHaveText("0:01");
  await page.click("#why");
  await expect(page.locator("#go")).toContainText("Resume");
  await page.click("#clear");
  await expect(page.locator("#littleHero")).toBeHidden();
});
