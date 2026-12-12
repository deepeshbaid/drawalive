import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
test("paper to game to portable offline copy", async ({ page, context }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#draw").click();
  const box = await page.locator("#paper").boundingBox();
  await page.mouse.move(box.x + 25, box.y + 25);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 123, { steps: 8 });
  await page.mouse.up();
  const pixels = await page.locator("#paper").evaluate((c) => c.toDataURL());
  await page.locator("#co").click();
  await page.locator("#levels button").nth(1).click();
  await page.locator("#go").click();
  await page.keyboard.down("ArrowRight");
  await expect(page.locator("#clock")).toHaveText("0:01");
  await page.keyboard.up("ArrowRight");
  const pending = page.waitForEvent("download");
  await page.locator("#share").click();
  const file = await pending,
    dest = test.info().outputPath("game.html");
  await file.saveAs(dest);
  await context.setOffline(true);
  await page.goto(pathToFileURL(dest).href);
  await expect(page.locator("#co")).toHaveText("2 players");
  await expect(page.locator("#levels button").nth(1)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await page.locator("#paper").evaluate((c) => c.toDataURL())).toEqual(
    pixels,
  );
  expect(errors).toEqual([]);
});
test("starter upload and narrow display", async ({ page }) => {
  await page.setViewportSize({ width: 345, height: 740 });
  await page.goto("/");
  const b = await page.locator("#paper").screenshot();
  await page
    .locator("#file")
    .setInputFiles({ name: "drawing.png", mimeType: "image/png", buffer: b });
  await page.locator("#apply").click();
  await page.locator("#edit").click();
  await expect(page.locator("#builder")).toBeVisible();
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBe(true);
});
