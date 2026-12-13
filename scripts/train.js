// Run with node scripts/train.js. No drawings, network access or external libraries.
import { writeFileSync } from "node:fs";
import { predict } from "../src/network.js";
let seed = 19213;
const rand = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const width = 12,
  base = 26 * width;
const w = Float64Array.from(
  { length: base + width + 1 },
  () => rand() * 0.4 - 0.2,
);
const hidden = new Float64Array(width),
  p = new Float64Array(25);
const alpha = (d) => Math.max(0, Math.min(1, 0.5 - d));
function sample() {
  const angle = rand() * 2 * Math.PI,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  const dist = rand() * 4 - 2,
    radius = 1.4 + rand() * 20,
    kind = Math.floor(rand() * 5),
    end = rand() * 3 - 1.5;
  const strength = rand() ** 2 * 1.8;
  let target;
  for (let i = 0; i < p.length; i++) {
    const x = (i % 5) - 2,
      y = Math.floor(i / 5) - 2,
      u = dx * x + dy * y + dist,
      v = dy * x - dx * y;
    const d =
      kind === 0
        ? Math.hypot(u + radius, v) - radius
        : kind === 1
          ? Math.max(u, v + end)
          : kind === 2
            ? Math.abs(u) - 1.5
            : kind === 3
              ? Math.min(u, v + end)
              : u;
    p[i] = alpha(d + strength * (rand() - 0.5));
    if (rand() < 0.013) p[i] = 1 - p[i];
    if (i === 12) target = alpha(d);
  }
  return target;
}
// Online cross-entropy gradient descent with a decaying learning rate.
for (let i = 0; i < 360000; i++) {
  const y = sample(),
    error = predict(p, w, hidden) - y;
  const delta = error * (0.016 * (1 - i / 360000) + 0.0007);
  w[base] -= delta;
  for (let j = 0; j < width; j++) {
    const a = hidden[j],
      d = delta * w[base + 1 + j] * (1 - a * a);
    w[base + 1 + j] -= delta * a;
    let at = 26 * j;
    w[at++] -= d;
    for (let k = 0; k < 25; k++) w[at++] -= d * p[k];
  }
}
const weights = Array.from(w, (n) => +n.toFixed(6));
seed = 87212;
let raw = 0,
  clean = 0;
for (let i = 0; i < 20000; i++) {
  const y = sample();
  raw += (p[12] - y) ** 2;
  clean += (predict(p, weights, hidden) - y) ** 2;
}
console.log(
  "Synthetic test MSE, input",
  raw / 20000,
  "prediction",
  clean / 20000,
);
if (clean >= raw) throw Error("No improvement on synthetic validation set");
writeFileSync(
  new URL("../src/ink-model.json", import.meta.url),
  JSON.stringify({ width, weights }) + "\n",
);
