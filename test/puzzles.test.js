import test from "node:test";
import assert from "node:assert/strict";
import { adjacent, maze, route, deck, problems } from "../src/puzzles.js";
let seed = 42;
const rng = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
for (let level = 0; level < 3; level++) {
  test(
    "maths in tier " + level + " has unique prompts and one valid choice",
    () => {
      for (const mode of ["hop", "times"])
        for (let n = 0; n < 60; n++) {
          const qs = problems(mode, level, rng);
          assert.equal(new Set(qs.map((q) => q.a + q.op + q.b)).size, 5);
          for (const { a, op, b, answer, choices } of qs) {
            assert.equal(
              answer,
              { "+": a + b, "−": a - b, "×": a * b, "÷": a / b }[op],
            );
            assert.ok(choices.includes(answer));
            assert.equal(new Set(choices).size, 3);
            assert.ok(choices.every((v) => Number.isInteger(v) && v >= 0));
            if (mode === "hop")
              assert.ok(Math.max(a, b, answer) <= [10, 20, 100][level]);
            if (!level && mode === "times") assert.ok([2, 5, 10].includes(b));
          }
          if ((mode === "hop" && level) || (mode === "times" && level === 2))
            assert.equal(new Set(qs.map((q) => q.op)).size, 2);
        }
    },
  );
  test("deck " + level + " has exactly two of every symbol", () => {
    const cards = deck(level, rng);
    assert.equal(cards.length, [6, 12, 16][level]);
    for (const value of cards)
      assert.equal(cards.filter((c) => c === value).length, 2);
  });
  test(
    "maze " + level + " connects every cell and visits all stars in order",
    () => {
      for (let n = 0; n < 20; n++) {
        const { width, height, links, stars } = maze(level, rng);
        links.forEach((edges, cell) => {
          for (const neighbor of edges) {
            assert.ok(adjacent(cell, width, height).includes(neighbor));
            assert.ok(links[neighbor].includes(cell));
          }
          assert.ok(route(links, 0, cell).length > 0);
        });
        assert.equal(links.flat().length, 2 * (width * height - 1));
        assert.deepEqual(
          route(links, 0, links.length - 1).filter((c) => stars.includes(c)),
          stars,
        );
        assert.equal(new Set(stars).size, 3);
      }
    },
  );
}
