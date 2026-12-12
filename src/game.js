export const worlds = [
  {
    name: "Clover Hills",
    ledges: [
      [184, 297, 138],
      [381, 218, 130],
      [582, 292, 119],
    ],
    stars: [
      [250, 245],
      [444, 167],
      [636, 241],
    ],
    holes: [],
  },
  {
    name: "Peach Peaks",
    ledges: [
      [140, 310, 93],
      [299, 232, 115],
      [477, 153, 97],
      [620, 257, 105],
    ],
    stars: [
      [185, 259],
      [525, 103],
      [678, 210],
    ],
    holes: [
      [240, 376],
      [511, 634],
    ],
  },
  {
    name: "Moonberry Bay",
    ledges: [
      [124, 313, 80],
      [269, 237, 80],
      [400, 150, 100],
      [555, 220, 85],
      [682, 300, 69],
    ],
    stars: [
      [162, 263],
      [439, 98],
      [593, 170],
    ],
    holes: [[185, 650]],
  },
];
export function fresh(two = false) {
  return {
    players: Array.from({ length: two ? 2 : 1 }, (_, i) => ({
      x: 60 + 38 * i,
      y: 390,
      dx: 0,
      dy: 0,
      facing: 1,
      grace: 7,
      buffer: 0,
      held: false,
    })),
    stars: [false, false, false],
    ticks: 0,
    won: false,
  };
}
export function validate(v) {
  if (
    !v ||
    !Number.isInteger(v.level) ||
    !worlds[v.level] ||
    !Array.isArray(v.custom) ||
    v.custom.length !== 3 ||
    !v.custom.every(
      (row) =>
        Array.isArray(row) &&
        row.length <= 16 &&
        row.every(
          (l) =>
            Array.isArray(l) &&
            l.length === 3 &&
            l.every(Number.isFinite) &&
            l[0] >= 0 &&
            l[1] >= 65 &&
            l[1] <= 367 &&
            l[2] >= 20 &&
            l[0] + l[2] <= 800,
        ),
    )
  )
    throw Error("Bad level");
  return v;
}
// Fixed 60 Hz, buffered jumps, one-way ledges, short grace period after edges.
export function tick(state, level, extra, inputs) {
  if (state.won) return;
  state.ticks++;
  const events = [];
  state.players.forEach((p, i) => {
    const [dir, jump] = inputs[i] || [0, false];
    if (jump && !p.held) p.buffer = 7;
    p.held = jump;
    if (p.buffer > 0 && p.grace > 0) {
      p.dy = -11.65;
      p.buffer = p.grace = 0;
      events.push("jump");
    }
    p.buffer--;
    p.grace--;
    p.dx += (dir * 4.3 - p.dx) * (dir ? 0.4 : 0.34);
    if (dir) p.facing = dir;
    p.x = Math.max(20, Math.min(780, p.x + p.dx));
    const prev = p.y;
    p.dy = Math.min(p.dy + 0.48, 13);
    p.y += p.dy;
    const platforms = [...level.ledges, ...extra];
    if (!level.holes.some(([a, b]) => p.x > a && p.x < b))
      platforms.push([0, 390, 800]);
    for (const [x, y, w] of platforms)
      if (
        p.x >= x - 9 &&
        p.x <= x + w + 9 &&
        p.dy >= 0 &&
        prev <= y &&
        p.y >= y
      ) {
        p.y = y;
        p.dy = 0;
        p.grace = 7;
      }
    if (p.y > 512) {
      Object.assign(p, { x: 60, y: 390, dx: 0, dy: 0, grace: 7 });
      events.push("fall");
    }
    level.stars.forEach(([x, y], k) => {
      if (!state.stars[k] && Math.hypot(x - p.x, y - (p.y - 26)) < 39) {
        state.stars[k] = true;
        events.push("star");
      }
    });
    if (
      state.stars.every(Boolean) &&
      p.x >= 736 &&
      p.y >= 300 &&
      p.y <= 396 &&
      !state.won
    ) {
      state.won = true;
      events.push("win");
    }
  });
  return events;
}
// Flood only paper connected to the perimeter so an enclosed white belly survives.
export function cutPaper(pixels, w, h, threshold) {
  const queue = new Int32Array(w * h),
    seen = new Uint8Array(w * h);
  let count = 0;
  function push(i) {
    if (seen[i]) return;
    seen[i] = 1;
    const k = i * 4;
    if (
      pixels[k + 3] === 0 ||
      Math.min(pixels[k], pixels[k + 1], pixels[k + 2]) >= threshold
    ) {
      pixels[k + 3] = 0;
      queue[count++] = i;
    }
  }
  for (let i = 0; i < w; i++) {
    push(i);
    push((h - 1) * w + i);
  }
  for (let i = 0; i < h; i++) {
    push(i * w);
    push(i * w + w - 1);
  }
  for (let n = 0; n < count; n++) {
    const a = queue[n];
    if (a >= w) push(a - w);
    if (a < w * (h - 1)) push(a + w);
    if (a % w) push(a - 1);
    if (a % w < w - 1) push(a + 1);
  }
}
export function bounds(data, w, h) {
  let l = w,
    r = 0,
    t = h,
    b = 0,
    ink = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[4 * (y * w + x) + 3] > 40) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
        ink++;
      }
  return ink > 28 ? [l, t, r - l + 1, b - t + 1] : null;
}
