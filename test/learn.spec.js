import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
const game = (page, id) => page.locator('[data-game="' + id + '"]').click();
const answer = async (page) => {
  const [left, op, right] = (
      await page.locator(".question").textContent()
    ).split(" "),
    a = Number(left),
    b = Number(right);
  return String({ "+": a + b, "−": a - b, "×": a * b, "÷": a / b }[op]);
};
test("wrong answer shows counters, retry a five-question round and play again", async ({
  page,
}) => {
  await page.goto("/");
  await game(page, "hop");
  await page.selectOption("#band", "1");
  for (let i = 0; i < 5; i++) {
    await expect(page.locator(".question")).toContainText("?");
    const value = await answer(page);
    if (i === 0) {
      const wrong = page
        .locator(".answer")
        .filter({ hasNotText: new RegExp("^" + value + "$") })
        .first();
      await wrong.click();
      await expect(page.locator(".model")).toBeVisible();
      await expect(page.locator("#progress")).toContainText("0 / 5");
    }
    await page
      .locator(".answer")
      .filter({ hasText: new RegExp("^" + value + "$") })
      .click();
    await expect(page.locator("#progress")).toContainText(i + 1 + " / 5");
  }
  await expect(page.locator("#result")).toContainText("Five stars!");
  const got = page.waitForEvent("download");
  await page.click("#badge");
  const file = await got;
  expect(file.suggestedFilename()).toBe("DrawAlive-Number-Hop.png");
  const data = await (
    await import("node:fs/promises")
  ).readFile(await file.path());
  expect(data.readUInt32BE(16)).toBe(960);
  expect(data.readUInt32BE(20)).toBe(960);
  await page.click("#more");
  await expect(page.locator("#progress")).toContainText("0 / 5");
  await expect(page.locator("#clock")).toBeHidden();
});
test("memory peek, miss, timer cleanup and complete all pairs", async ({
  page,
}) => {
  await page.goto("/");
  await game(page, "pairs");
  await page.click("#hint");
  const cards = page.locator(".card");
  const symbols = await cards.locator("b").allTextContents();
  await expect(page.locator(".card.open")).toHaveCount(0);
  await cards.first().click();
  await cards.nth(symbols.findIndex((v) => v !== symbols[0])).click();
  await expect(page.locator(".card.open")).toHaveCount(0);
  for (const symbol of new Set(symbols)) {
    await cards.nth(symbols.indexOf(symbol)).click();
    await cards.nth(symbols.lastIndexOf(symbol)).click();
  }
  await expect(page.locator("#more")).toBeVisible();
  await page.click("#more");
  await page.click("#hint");
  await game(page, "maze");
  await expect(page.locator(".lab")).toBeVisible();
});
test("star maze hint leads through the walls with taps and keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  await game(page, "maze");
  for (let i = 0; i < 24; i++) {
    await page.click("#hint");
    const next = page.locator(".lab .help");
    await expect(next).toHaveCount(1);
    if (i % 2) await next.click();
    else {
      const d = await page.locator(".lab").evaluate((l) => {
        const all = [...l.querySelectorAll("button")];
        return (
          all.indexOf(l.querySelector(".help")) -
          all.indexOf(l.querySelector(".here"))
        );
      });
      await page.keyboard.press(
        { 1: "ArrowRight", "-1": "ArrowLeft", 6: "ArrowDown", "-6": "ArrowUp" }[
          d
        ],
      );
    }
    await expect(page.locator(".lab .help")).toHaveCount(0);
    if ((await page.locator("#progress").textContent()).includes("3 / 3"))
      break;
  }
  await expect(page.locator("#result")).toContainText("Maze master!");
  await page.click("#more");
  await page.click("#clear");
  await expect(page.locator("#toPaper")).toBeVisible();
  await page.click("#undo");
  await expect(page.locator(".lab .mascot")).toBeVisible();
});
test("an edited hero survives offline maths, division and big-screen fallback", async ({
  page,
  context,
}, testInfo) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", { value: false }),
  );
  await page.goto("/");
  await game(page, "times");
  await page.selectOption("#band", "2");
  const sprite = () =>
    page.locator(".jumper canvas").evaluate((c) => c.toDataURL());
  const cat = await sprite();
  await page.click("#draw");
  const box = await page.locator("#paper").boundingBox();
  await page.mouse.move(box.x + 30, box.y + 50);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 120, { steps: 7 });
  await page.mouse.move(box.x + 150, box.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(".jumper canvas")).toBeVisible();
  const hero = await sprite();
  expect(hero).not.toBe(cat);
  const download = page.waitForEvent("download");
  await page.click("#share");
  const path = testInfo.outputPath("maths.html");
  await (await download).saveAs(path);
  await context.setOffline(true);
  await page.goto(pathToFileURL(path).href);
  await expect(page.locator("#band")).toHaveValue("2");
  expect(await sprite()).toBe(hero);
  await page.click("#expand");
  await expect(page.locator("#expand")).toHaveText("Exit");
  await expect(page.locator(".question")).toContainText("×");
  const idx = (await page.locator(".answer").allTextContents()).indexOf(
    await answer(page),
  );
  await page.keyboard.press(String(idx + 1));
  await expect(page.locator(".question")).toContainText("÷");
  await page.click("#hint");
  await expect(page.locator(".model")).toContainText("equal rows");
  await page.keyboard.press("Escape");
  await expect(page.locator("#expand")).toHaveText("Big screen");
  expect(errors).toEqual([]);
});
test("game controls fit the big screen across sizes and exit restores the editor", async ({
  page,
}) => {
  await page.goto("/");
  await page.click("#expand");
  for (const [width, height] of [
    [345, 740],
    [568, 320],
    [844, 390],
    [1280, 720],
    [1920, 1080],
    [3840, 2160],
  ]) {
    await page.setViewportSize({ width, height });
    for (const id of ["run", "hop", "times", "pairs", "maze"]) {
      await game(page, id);
      const overflow = await page
        .locator("#game")
        .evaluate((g) => [
          g.scrollWidth - g.clientWidth,
          g.scrollHeight - g.clientHeight,
        ]);
      expect(overflow, id + " at " + width).toEqual([0, 0]);
    }
  }
  await page.click("#expand");
  await expect(page.locator("body")).not.toHaveClass(/big/);
  await expect(page.locator("#paper")).toBeVisible();
});
