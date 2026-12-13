import test from "node:test";
import assert from "node:assert/strict";
import { bucket, colourIn, rgb, tidy } from "../src/ink.js";
import { tune } from "../src/music.js";

function sketch() {
  const width = 20,
    height = 20,
    data = new Uint8ClampedArray(width * height * 4);
  const put = (x, y, v) => data.set(v, (y * width + x) * 4);
  for (let i = 3; i <= 16; i++)
    for (const k of [3, 16]) {
      put(i, k, [40, 37, 65, 255]);
      put(k, i, [40, 37, 65, 255]);
    }
  const pixel = (x, y) => [
    ...data.slice((y * width + x) * 4, (y * width + x + 1) * 4),
  ];
  return { width, height, data, put, pixel };
}
test("fill inside, preserve outlines and exterior, recolour without changing neighbors", () => {
  const s = sketch();
  assert.equal(bucket(s, 6, 6, rgb("#ff3344")), true);
  assert.deepEqual(s.pixel(4, 4), [255, 51, 68, 255]);
  assert.deepEqual(s.pixel(3, 4), [40, 37, 65, 255]);
  assert.deepEqual(s.pixel(2, 4), [0, 0, 0, 0]);
  assert.equal(bucket(s, 6, 6, rgb("#012345")), true);
  assert.deepEqual(s.pixel(15, 15), [1, 35, 69, 255]);
});
test("reject open paint areas and out-of-bounds taps", () => {
  const s = sketch();
  s.put(3, 6, [0, 0, 0, 0]);
  const snapshot = s.data.slice();
  for (const [x, y] of [
    [4, 4],
    [0, 0],
    [20, 4],
    [-1, 5],
  ])
    assert.equal(bucket(s, x, y, [1, 2, 3]), false);
  assert.deepEqual(s.data, snapshot);
});
test("automatic colouring preserves a line and existing pigment", () => {
  const s = sketch();
  s.put(6, 7, [120, 128, 210, 255]);
  assert.equal(colourIn(s, [[255, 204, 88]]), 1);
  assert.deepEqual(s.pixel(6, 7), [120, 128, 210, 255]);
  assert.deepEqual(s.pixel(4, 4), [255, 204, 88, 255]);
  assert.deepEqual(s.pixel(3, 4), [40, 37, 65, 255]);
  assert.deepEqual(s.pixel(0, 0), [0, 0, 0, 0]);
});
test("local model smooths synthetic edge noise without replacing a solid area", () => {
  const s = sketch();
  for (let y = 0; y < 20; y++)
    for (let x = 0; x < 20; x++) s.put(x, y, [25, 25, 35, x < 10 ? 255 : 0]);
  s.put(9, 10, [25, 25, 35, 50]);
  s.put(10, 7, [25, 25, 35, 180]);
  tidy(s);
  assert.ok(s.pixel(9, 10)[3] > 50);
  assert.ok(s.pixel(10, 7)[3] < 180);
  assert.deepEqual(s.pixel(5, 5), [25, 25, 35, 255]);
  assert.equal(s.pixel(15, 5)[3], 0);
});
test("the tune is a bounded non-silent sixteen bar loop", () => {
  const samples = tune();
  assert.equal(samples.length, Math.round(((22050 * 60) / 104) * 64));
  assert.ok(samples.every((n) => Number.isFinite(n) && Math.abs(n) < 1));
  assert.ok(samples.some((n) => Math.abs(n) > 0.05));
  assert.ok(Math.abs(samples[0] - samples.at(-1)) < 0.002);
});
