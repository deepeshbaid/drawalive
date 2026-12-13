import model from "./ink-model.json" with { type: "json" };
import { predict } from "./network.js";

// Visit four-connected regions so thin diagonal outlines contain the paint.
function regionFinder(w, h) {
  const seen = new Uint8Array(w * h),
    queue = new Int32Array(w * h);
  return function visit(start, accept, fill) {
    if (seen[start] || !accept(start)) return;
    let count = 0,
      open = false;
    function push(n) {
      if (seen[n] || !accept(n)) return;
      seen[n] = 1;
      queue[count++] = n;
    }
    push(start);
    for (let i = 0; i < count; i++) {
      const n = queue[i],
        x = n % w;
      if (n < w || n >= w * (h - 1) || x === 0 || x === w - 1) open = true;
      if (n >= w) push(n - w);
      if (n < w * (h - 1)) push(n + w);
      if (x > 0) push(n - 1);
      if (x < w - 1) push(n + 1);
    }
    return fill(queue.subarray(0, count), open);
  };
}
export const rgb = (hex) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function paintRegion(data, list, color, blank) {
  for (const n of list) {
    const k = n * 4,
      alpha = blank ? data[k + 3] / 255 : 0;
    for (let j = 0; j < 3; j++)
      data[k + j] = data[k + j] * alpha + color[j] * (1 - alpha);
    data[k + 3] = 255;
  }
}
export function bucket({ data, width: w, height: h }, x, y, color) {
  if (x < 0 || y < 0 || x >= w || y >= h) return false;
  const start = Math.floor(y) * w + Math.floor(x),
    i = start * 4,
    blank = data[i + 3] < 128;
  const matches = (n) => {
    const k = n * 4;
    if (blank) return data[k + 3] < 128;
    return (
      data[k + 3] >= 128 &&
      Math.abs(data[k] - data[i]) < 38 &&
      Math.abs(data[k + 1] - data[i + 1]) < 38 &&
      Math.abs(data[k + 2] - data[i + 2]) < 38
    );
  };
  return regionFinder(w, h)(start, matches, (cells, open) => {
    if (blank && open) return false;
    paintRegion(data, cells, color, blank);
    return true;
  });
}
export function colourIn({ data, width: w, height: h }, colours) {
  const visit = regionFinder(w, h);
  let index = 0;
  const transparent = (n) => data[n * 4 + 3] < 128;
  function fill(cells, open) {
    if (!open && cells.length > 24)
      paintRegion(data, cells, colours[index++ % colours.length], true);
  }
  for (let n = 0; n < w * h; n++) visit(n, transparent, fill);
  return index;
}
// Predict coverage on the silhouette and on dark internal strokes.
// Keep original colours, using nearby pigment to extend edges into clear pixels.
export function tidy({ data, width: w, height: h }) {
  const original = data.slice(),
    patch = new Float32Array(25),
    hidden = new Float32Array(model.width);
  const opacity = new Float32Array(w * h),
    ink = new Float32Array(w * h);
  for (let n = 0; n < w * h; n++) {
    const k = n * 4;
    opacity[n] = data[k + 3] / 255;
    ink[n] =
      opacity[n] *
      Math.min(
        1,
        Math.max(0, (128 - (data[k] + 2 * data[k + 1] + data[k + 2]) / 4) / 70),
      );
  }
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      const n = y * w + x,
        k = n * 4;
      let min = 1,
        max = 0,
        lo = 1,
        hi = 0,
        light = n,
        dark = n,
        mass = n;
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const m = n + w * j + i;
          if (opacity[m] > max) {
            max = opacity[m];
            mass = m;
          }
          min = Math.min(min, opacity[m]);
          if (ink[m] < lo) {
            lo = ink[m];
            light = m;
          }
          if (ink[m] > hi) {
            hi = ink[m];
            dark = m;
          }
        }
      const edge = max - min > 0.12;
      if (!edge && (min < 0.95 || hi - lo < 0.55)) continue;
      const field = edge ? opacity : ink;
      let at = 0;
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) patch[at++] = field[n + j * w + i];
      const predicted = predict(patch, model.weights, hidden);
      if (edge) {
        const value = 0.88 * predicted + 0.12 * opacity[n];
        data[k + 3] = value < 0.06 ? 0 : value > 0.95 ? 255 : 255 * value;
        if (opacity[n] === 0 && data[k + 3])
          for (let i = 0; i < 3; i++) data[k + i] = original[mass * 4 + i];
      } else {
        const delta = predicted - ink[n],
          other = delta > 0 ? dark : light;
        const t = Math.min(0.7, Math.abs(delta) * 0.8);
        for (let i = 0; i < 3; i++)
          data[k + i] = original[k + i] * (1 - t) + original[other * 4 + i] * t;
      }
    }
}
