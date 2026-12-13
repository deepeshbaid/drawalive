import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
const hash = (s) => createHash("sha256").update(s).digest("hex");
const pixels = async (page) =>
  hash(await page.locator("#paper").evaluate((c) => c.toDataURL()));
const point = (page, x, y) =>
  page
    .locator("#paper")
    .evaluate(
      (c, [x, y]) => [...c.getContext("2d").getImageData(x, y, 1, 1).data],
      [x, y],
    );
test("shape outlines, bucket, custom colour, erase and undo", async ({
  page,
}) => {
  await page.goto("/");
  await page.click("#draw");
  await page.click("[data-tool=shape]");
  for (const name of ["rect", "oval", "heart", "triangle", "line", "star"]) {
    await page.click("[data-shape=" + name + "]");
    const empty = await pixels(page);
    await page.click("#paper");
    expect(await pixels(page)).not.toBe(empty);
    await page.click("#undo");
    expect(await pixels(page)).toBe(empty);
  }
  await page.click("[data-shape=rect]");
  const b = await page.locator("#paper").boundingBox();
  await page.mouse.move(b.x + 40, b.y + 40);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 40, b.y + b.height - 40, { steps: 8 });
  await page.mouse.up();
  const outline = await pixels(page);
  expect((await point(page, 300, 250))[3]).toBe(0);
  await page.click("[data-tool=fill]");
  await page.locator("#customColour").fill("#3366cc");
  await page.click("#paper");
  expect(await point(page, 300, 250)).toEqual([51, 102, 204, 255]);
  await page.click("#paper", { position: { x: 8, y: 8 } });
  await expect(page.locator("#notice")).toContainText("closed shape");
  expect((await point(page, 10, 10))[3]).toBe(0);
  await page.click("#erase");
  await page.click("#paper");
  expect((await point(page, 300, 250))[3]).toBe(0);
  await page.click("#undo");
  expect(await point(page, 300, 250)).toEqual([51, 102, 204, 255]);
  await page.click("#undo");
  expect(await pixels(page)).toBe(outline);
});
test("Ctrl+Z and Command+Z undo pad edits one at a time in any game", async ({
  page,
}) => {
  await page.goto("/");
  await page.click('[data-game="hop"]');
  await page.click("#draw");
  const blank = await pixels(page);
  await page.click("#paper");
  const mark = await pixels(page);
  expect(mark).not.toBe(blank);
  await page.click("#clear");
  await page.keyboard.press("Control+z");
  expect(await pixels(page)).toBe(mark);
  await page.keyboard.press("Control+Shift+z");
  expect(await pixels(page)).toBe(mark);
  await page.keyboard.press("Meta+z");
  expect(await pixels(page)).toBe(blank);
  await page.keyboard.press("Control+z");
  await expect(page.locator("#undo")).toBeDisabled();
  await expect(page.locator('[data-game="hop"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
test("pad undo cancels an unfinished stroke and leaves dialogs and game controls alone", async ({
  page,
}) => {
  await page.goto("/");
  await page.click("#draw");
  const blank = await pixels(page);
  const box = await page.locator("#paper").boundingBox();
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 120, box.y + 110);
  expect(await pixels(page)).not.toBe(blank);
  await page.keyboard.press("Control+z");
  await page.mouse.up();
  expect(await pixels(page)).toBe(blank);
  await page.click("#paper");
  const mark = await pixels(page);
  await page.click("#boost");
  await page.keyboard.press("Control+z");
  await page.click("#cancelBoost");
  await page.locator("#size").focus();
  await page.keyboard.press("Control+z");
  await page.click("#expand");
  await page.keyboard.press("Control+z");
  await page.click("#expand");
  expect(await pixels(page)).toBe(mark);
});
test("AI preview and badge-style edits stay local and export the exact hero", async ({
  page,
  context,
}, testInfo) => {
  await page.goto("/");
  await context.setOffline(true);
  await page.click("#draw");
  await expect(page.locator("#boost")).toBeDisabled();
  await page.click("[data-tool=shape]");
  await page.click("#paper");
  const original = await pixels(page);
  await page.evaluate(() => {
    window.orig = document
      .querySelector("#paper")
      .getContext("2d")
      .getImageData(0, 0, 600, 500).data;
  });
  await page.click("#boost");
  await page.click("#cancelBoost");
  expect(await pixels(page)).toBe(original);
  await page.click("#boost");
  const styles = page.locator("#styles button");
  const choices = [];
  for (let i = 0; i < 3; i++) {
    await styles.nth(i).click();
    choices.push(await page.locator("#after").evaluate((c) => c.toDataURL()));
  }
  expect(new Set(choices).size).toBe(3);
  await page.click("#useBoost");
  expect(await pixels(page)).toBe(hash(choices[2]));
  await page.click("#undo");
  // A premultiplied alpha round trip can shift a translucent colour by one unit.
  expect(
    await page.evaluate(() => {
      const now = document
        .querySelector("#paper")
        .getContext("2d")
        .getImageData(0, 0, 600, 500).data;
      return now.every(
        (v, i) =>
          v === window.orig[i] ||
          (i % 4 !== 3 &&
            now[i | 3] < 255 &&
            Math.abs(v - window.orig[i]) <= 1),
      );
    }),
  ).toBe(true);
  await page.click("#boost");
  await page.click("#useBoost");
  const exported = await page.locator("#paper").evaluate((c) => c.toDataURL());
  const pending = page.waitForEvent("download");
  await page.click("#share");
  const html = testInfo.outputPath("studio.html");
  await (await pending).saveAs(html);
  await page.goto(pathToFileURL(html).href);
  // Compare the actual displayed pixels to an independent decode of the saved PNG.
  expect(
    await page.evaluate(async (src) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 500;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(im, 0, 0);
      const original = ctx.getImageData(0, 0, 600, 500).data;
      const restored = document
        .getElementById("paper")
        .getContext("2d")
        .getImageData(0, 0, 600, 500).data;
      return original.every((v, i) => v === restored[i]);
    }, exported),
  ).toBe(true);
  await page.click("#boost");
  await expect(page.locator("#after")).toBeVisible();
});
test("music switch runs a loop independently from effects and stops from big screen", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    window.loops = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.loops.push(this);
      return start.apply(this, args);
    };
  });
  await page.goto("/");
  await expect(page.locator("#music")).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => window.loops.length)).toBe(0);
  await page.click("#sound");
  await page.click("#music");
  await page.waitForFunction(
    () => window.loops[0]?.context.state === "running",
  );
  await page.evaluate(() => {
    window.loops[0].addEventListener("ended", () => (window.stopped = true));
  });
  await page.click("#expand");
  await expect(page.locator("#bigMusic")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.click("#bigMusic");
  await page.waitForFunction(() => window.stopped);
  await page.click("#expand");
  await expect(page.locator("#music")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#sound")).toHaveAttribute("aria-pressed", "false");
});
test("touch stamp with solid colour on a small screen", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 345, height: 730 },
  });
  await page.goto(baseURL);
  await page.tap("#draw");
  await page.tap("[data-tool=shape]");
  await page.tap("[data-shape=heart]");
  await page.tap("#solid");
  await page.tap("[aria-label=Orange]");
  await page.tap("#paper");
  expect(await point(page, 300, 250)).toEqual([255, 117, 65, 255]);
  await page.tap("#boost");
  await expect(page.locator("#useBoost")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(345);
  await page.close();
});
