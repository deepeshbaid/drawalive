const integer = (n, rng) => Math.floor(rng() * n);
export function shuffled(items, rng = Math.random) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = integer(i + 1, rng);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export const bands = {
  hop: ["+ to 10", "+ and − to 20", "+ and − to 100"],
  times: ["× 2, 5, 10", "× to 10", "× and ÷ to 12"],
  maze: ["Easy · 6 × 4", "Medium · 8 × 5", "Hard · 10 × 6"],
  pairs: ["3 pairs", "6 pairs", "8 pairs"],
};
export function problems(mode, band, rng = Math.random) {
  // Choose distinct questions from bounded sets. In mixed rounds the operations alternate.
  const tables = [[], []],
    cap = [10, 20, 100][band];
  if (mode === "hop") {
    for (let a = 1; a < cap; a++)
      for (let b = 1; a + b <= cap; b++) {
        tables[0].push([a, "+", b, a + b]);
        tables[1].push([a + b, "−", b, a]);
      }
  } else {
    const size = band === 2 ? 12 : 10;
    for (let a = 1; a <= size; a++)
      for (let b = 2; b <= size; b++) {
        if (!band && ![2, 5, 10].includes(b)) continue;
        tables[0].push([a, "×", b, a * b]);
        tables[1].push([a * b, "÷", b, a]);
      }
  }
  return Array.from({ length: 5 }, (_, i) => {
    const mixed = mode === "hop" ? band > 0 : band === 2;
    const list = tables[mixed ? i % 2 : 0];
    const [[a, op, b, answer]] = list.splice(integer(list.length, rng), 1);
    const gap = op === "×" ? b : op === "÷" ? 1 : band === 2 ? 10 : 2;
    const max = mode === "hop" ? cap : op === "÷" ? 12 : band === 2 ? 144 : 100;
    const distractors = shuffled(
      [...new Set([gap, -gap, -1, 1, 2, -2])]
        .map((n) => n + answer)
        .filter((n) => n >= 0 && n <= max),
      rng,
    ).slice(0, 2);
    return {
      a,
      op,
      b,
      answer,
      choices: shuffled([answer, ...distractors], rng),
    };
  });
}
export function deck(band, rng = Math.random) {
  const cards = shuffled([0, 1, 2, 3, 4, 5, 6, 7], rng).slice(
    0,
    [3, 6, 8][band],
  );
  return shuffled([...cards, ...cards], rng);
}
export function adjacent(cell, width, height) {
  const col = cell % width;
  return [
    cell >= width ? cell - width : null,
    col < width - 1 ? cell + 1 : null,
    cell < width * (height - 1) ? cell + width : null,
    col ? cell - 1 : null,
  ];
}
export function route(links, start, finish) {
  const parent = new Map([[start, null]]),
    queue = [start];
  for (const cell of queue) {
    if (cell === finish) {
      const path = [];
      for (let pos = finish; pos !== null; pos = parent.get(pos))
        path.unshift(pos);
      return path;
    }
    for (const n of links[cell])
      if (!parent.has(n)) {
        parent.set(n, cell);
        queue.push(n);
      }
  }
  return [];
}
export function maze(band, rng = Math.random) {
  const width = 6 + 2 * band,
    height = 4 + band;
  const links = Array.from({ length: width * height }, () => []);
  const stack = [0];
  // A randomized spanning tree gives every pair of cells exactly one simple path.
  while (stack.length) {
    const here = stack.at(-1);
    const choices = adjacent(here, width, height).filter(
      (n) => n !== null && n !== 0 && !links[n].length,
    );
    if (!choices.length) {
      stack.pop();
      continue;
    }
    const next = choices[integer(choices.length, rng)];
    links[here].push(next);
    links[next].push(here);
    stack.push(next);
  }
  const path = route(links, 0, links.length - 1);
  return {
    width,
    height,
    links,
    stars: [
      path[Math.floor(path.length / 3)],
      path[Math.floor((path.length * 2) / 3)],
      path.at(-1),
    ],
  };
}
