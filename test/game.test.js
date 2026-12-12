import test from "node:test";
import assert from "node:assert/strict";
import {
  tick,
  fresh,
  worlds,
  cutPaper,
  bounds,
  validate,
} from "../src/game.js";
test("border flood preserves enclosed paper", () => {
  const p = new Uint8ClampedArray(7 * 7 * 4).fill(255);
  for (let y = 1; y < 6; y++)
    for (let x = 1; x < 6; x++)
      if (x === 1 || x === 5 || y === 1 || y === 5) p[4 * (y * 7 + x)] = 5;
  cutPaper(p, 7, 7, 200);
  assert.equal(p[3], 0);
  assert.equal(p[4 * 24 + 3], 255);
  assert.equal(bounds(new Uint8Array(400), 10, 10), null);
});
test("both players share stars, finish requires them", () => {
  const s = fresh(true);
  s.players[0].x = 760;
  tick(s, worlds[0], [], []);
  assert.equal(s.won, false);
  for (const [x, y] of worlds[0].stars) {
    Object.assign(s.players[1], { x, y: y + 25 });
    tick(s, worlds[0], [], []);
  }
  tick(s, worlds[0], [], []);
  assert.equal(s.won, true);
});
test("jump lands on a drawn ledge and held key does not autojump", () => {
  const s = fresh();
  for (let i = 0; i < 90; i++)
    tick(s, worlds[0], [[20, 300, 100]], [[0, true]]);
  assert.equal(s.players[0].y, 300);
});
test("bad ledges rejected and falls respawn", () => {
  assert.throws(() =>
    validate({ level: 0, custom: [[[700, 300, 400]], [], []] }),
  );
  const s = fresh();
  Object.assign(s.players[0], { x: 240, y: 500, dy: 13 });
  tick(s, worlds[2], [], []);
  assert.equal(s.players[0].x, 60);
});
test("all three worlds can be completed using movement and jump inputs only", () => {
  for (const [i, w] of worlds.entries()) {
    const s = fresh(),
      p = s.players[0];
    function run(target, jump) {
      for (let f = 0; f < 120; f++) {
        const delta = target - p.x;
        if (f > 2 && Math.abs(delta) < 6 && p.grace > 0) break;
        tick(
          s,
          w,
          [],
          [[Math.abs(delta) < 5 ? 0 : Math.sign(delta), jump && f === 0]],
        );
        if (s.won) break;
      }
    }
    run(115, false);
    for (const [x, y, width] of w.ledges) {
      run(x + width / 2, true);
      run(x + width - 8, false);
    }
    run(769, true);
    assert.equal(s.won, true, w.name);
    assert.deepEqual(s.stars, [true, true, true]);
  }
});
