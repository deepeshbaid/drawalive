import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";

const orange = [255, 117, 65, 255],
  empty = [0, 0, 0, 0];
const pixel = (page, x, y) =>
  page
    .locator("#paper")
    .evaluate(
      (c, [x, y]) => [...c.getContext("2d").getImageData(x, y, 1, 1).data],
      [x, y],
    );
const drawing = (page) => page.locator("#paper").evaluate((c) => c.toDataURL());
async function position(page) {
  const b = await page.locator("#paper").boundingBox();
  return (x, y) => [b.x + (x * b.width) / 600, b.y + (y * b.height) / 500];
}
async function drag(page, x, y, tx = x, ty = y) {
  const at = await position(page);
  await page.mouse.move(...at(x, y));
  await page.mouse.down();
  await page.mouse.move(...at(tx, ty), { steps: 5 });
  await page.mouse.up();
}
async function start(page) {
  await page.goto("/");
  await page.click("#draw");
  await page.click("[data-tool=shape]");
  await page.click("[data-shape=rect]");
  await page.click("[aria-label=Orange]");
}
test("move an outline by its centre, fill it and move it back with the colour intact", async ({
  page,
}) => {
  await start(page);
  await drag(page, 150, 250);
  await page.click("#selectPiece");
  await drag(page, 150, 250, 400, 250);
  expect(await pixel(page, 330, 250)).toEqual(orange);
  expect(await pixel(page, 80, 250)).toEqual(empty);
  await page.click("[data-tool=fill]");
  await drag(page, 400, 250);
  expect(await pixel(page, 400, 250)).toEqual(orange);
  await page.click("#selectPiece");
  await expect(page.locator("#pieces button")).toHaveCount(1);
  await drag(page, 400, 250, 150, 250);
  expect(await pixel(page, 400, 250)).toEqual(empty);
  expect(await pixel(page, 150, 250)).toEqual(orange);
  await page.keyboard.press("Control+z");
  expect(await pixel(page, 400, 250)).toEqual(orange);
  expect(await pixel(page, 150, 250)).toEqual(empty);
});

test("overlap, reorder and recover a hidden piece from a saved offline game", async ({
  page,
  context,
}, info) => {
  await start(page);
  await page.check("#solid");
  await drag(page, 120, 250);
  await page.click("[aria-label=Purple]");
  await drag(page, 300, 140, 520, 360);
  const purple = await pixel(page, 410, 250);
  expect(purple).not.toEqual(orange);
  expect(purple).not.toEqual(empty);
  await page.click("#selectPiece");
  await drag(page, 120, 250, 410, 250);
  expect(await pixel(page, 410, 250)).toEqual(purple);
  expect(await pixel(page, 120, 250)).toEqual(empty);
  await page.click("#toFront");
  expect(await pixel(page, 410, 250)).toEqual(orange);
  await page.click("#toBack");
  expect(await pixel(page, 410, 250)).toEqual(purple);
  const file = info.outputPath("pieces.html");
  const saving = page.waitForEvent("download");
  await page.click("#share");
  await (await saving).saveAs(file);
  await context.setOffline(true);
  await page.goto(pathToFileURL(file).href);
  await page.click("#selectPiece");
  await expect(page.locator("#pieces button")).toHaveCount(2);
  await page.click("#pieces button:first-child");
  await drag(page, 410, 250, 120, 250);
  expect(await pixel(page, 120, 250)).toEqual(orange);
  expect(await pixel(page, 410, 250)).toEqual(purple);
});

test("move a stroke and shape together, nudge, clamp to the pad, cancel and undo", async ({
  page,
}) => {
  await start(page);
  await page.check("#solid");
  await drag(page, 130, 150);
  await page.click("[data-tool=pen]");
  await drag(page, 300, 150, 460, 150);
  const before = await drawing(page);
  await page.click("#selectPiece");
  await page.click("#multi");
  await page.click("#pieces button:first-child");
  await page.click("#pieces button:last-child");
  await drag(page, 130, 150, 130, 320);
  expect(await pixel(page, 130, 320)).toEqual(orange);
  expect(await pixel(page, 370, 320)).toEqual(orange);
  expect(await pixel(page, 370, 150)).toEqual(empty);
  const frame = page.locator("#selection");
  const old = (await frame.boundingBox()).x;
  await page.keyboard.press("Shift+ArrowRight");
  expect((await frame.boundingBox()).x - old).toBeCloseTo(
    (await page.locator("#paper").boundingBox()).width / 60,
    1,
  );
  const moved = await drawing(page);
  const at = await position(page);
  await page.mouse.move(...at(140, 320));
  await page.mouse.down();
  await page.mouse.move(...at(250, 180));
  await page.keyboard.press("Control+z");
  await page.mouse.up();
  expect(await drawing(page)).toBe(moved);
  await drag(page, 140, 320, -100, 320);
  expect(await pixel(page, 1, 320)).toEqual(orange);
  for (let i = 0; i < 3; i++) await page.keyboard.press("Control+z");
  expect(await drawing(page)).toBe(before);
});

test("grab a thin line just beside its ink and undo a merged preview", async ({
  page,
}) => {
  await start(page);
  await drag(page, 120, 250);
  await page.click("[data-shape=line]");
  await page.locator("#size").evaluate((el) => {
    el.value = 3;
    el.dispatchEvent(new Event("input"));
  });
  await drag(page, 260, 250, 480, 250);
  await page.click("#selectPiece");
  await drag(page, 370, 255, 370, 125);
  await expect(page.locator("#pieces button:last-child")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect((await pixel(page, 370, 120))[3]).toBeGreaterThan(0);
  // Chrome can round an unpremultiplied channel to 127 or 128 for the
  // same stored 5/255 at alpha 10/255. Compare actual colour and alpha.
  const storedPixels = () =>
    page.locator("#paper").evaluate(async (canvas) => {
      const { data } = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < data.length; i += 4) {
        for (let j = 0; j < 3; j++)
          data[i + j] = Math.round((data[i + j] * data[i + 3]) / 255);
      }
      return Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
      );
    });
  const separate = await storedPixels();
  await page.click("#boost");
  await page.click("#useBoost");
  await expect(page.locator("#pieces button")).toHaveCount(1);
  await page.click("#undo");
  await expect(page.locator("#pieces button")).toHaveCount(2);
  expect(await storedPixels()).toEqual(separate);
});

test("touch drag on a narrow screen moves a stamped shape without scrolling", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 345, height: 730 },
  });
  await page.goto(baseURL);
  for (const selector of [
    "#draw",
    "[data-tool=shape]",
    "#solid",
    "[aria-label=Orange]",
    "#paper",
    "#selectPiece",
  ])
    await page.tap(selector);
  const at = await position(page),
    session = await page.context().newCDPSession(page);
  const scroll = await page.evaluate(() => scrollY);
  for (const [type, pos] of [
    ["touchStart", 300],
    ["touchMove", 360],
    ["touchMove", 475],
    ["touchEnd", null],
  ]) {
    const [x, y] = at(pos, 250);
    await session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pos ? [{ x, y }] : [],
    });
  }
  expect(await pixel(page, 300, 250)).toEqual(empty);
  expect(await pixel(page, 475, 250)).toEqual(orange);
  expect(await page.evaluate(() => scrollY)).toBe(scroll);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(345);
  await page.close();
});
