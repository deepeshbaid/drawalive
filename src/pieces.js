import { $, clamp, imageOf, notice } from "./util";
import { bucket } from "./ink";

const W = 600,
  H = 500;
const masks = new WeakMap();
export function surface(width = W, height = H) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c.getContext("2d", { willReadFrequently: true });
}

// Bitmaps are immutable after insertion. Moving a piece only changes its coordinates,
// so the undo stack shares untouched pixels and never stores drag previews.
function crop(ctx, x = 0, y = 0) {
  const { width: w, height: h } = ctx.canvas;
  const pixels = ctx.getImageData(0, 0, w, h).data;
  let l = w,
    t = h,
    r = -1,
    b = -1;
  for (let i = 0; i < w * h; i++)
    if (pixels[4 * i + 3]) {
      const col = i % w,
        row = Math.floor(i / w);
      l = Math.min(l, col);
      r = Math.max(r, col);
      t = Math.min(t, row);
      b = Math.max(b, row);
    }
  if (r < l) return null;
  const out = surface(r - l + 1, b - t + 1);
  out.drawImage(ctx.canvas, -l, -t);
  return { x: x + l, y: y + t, canvas: out.canvas };
}
function single(ctx) {
  const p = crop(ctx);
  return p ? [p] : [];
}

function box(items) {
  const left = Math.min(...items.map((p) => p.x)),
    top = Math.min(...items.map((p) => p.y));
  return {
    left,
    top,
    right: Math.max(...items.map((p) => p.x + p.canvas.width)),
    bottom: Math.max(...items.map((p) => p.y + p.canvas.height)),
  };
}
function inside(p, x, y) {
  return (
    x >= p.x &&
    y >= p.y &&
    x < p.x + p.canvas.width &&
    y < p.y + p.canvas.height
  );
}
// Flood from the outside so a child can grab anywhere inside a hollow shape.
function contains(p, x, y) {
  if (!inside(p, x, y)) return false;
  const { canvas: c } = p,
    w = c.width,
    h = c.height;
  if (!masks.has(c)) {
    const rgba = c.getContext("2d").getImageData(0, 0, w, h).data;
    const free = new Uint8Array(w * h),
      queue = new Int32Array(w * h);
    let n = 0;
    function visit(i) {
      if (!free[i] && rgba[i * 4 + 3] < 80) {
        free[i] = 1;
        queue[n++] = i;
      }
    }
    for (let i = 0; i < w; i++) {
      visit(i);
      visit(w * (h - 1) + i);
    }
    for (let i = 0; i < h; i++) {
      visit(i * w);
      visit(i * w + w - 1);
    }
    for (let i = 0; i < n; i++) {
      const j = queue[i];
      if (j >= w) visit(j - w);
      if (j < w * (h - 1)) visit(j + w);
      if (j % w) visit(j - 1);
      if (j % w < w - 1) visit(j + 1);
    }
    masks.set(c, free);
  }
  return !masks.get(c)[Math.floor(y - p.y) * w + Math.floor(x - p.x)];
}

// Give thin strokes some extra room on touch screens. An exact hit always wins.
function near(p, x, y, radius) {
  const l = Math.max(p.x, Math.floor(x - radius)),
    r = Math.min(p.x + p.canvas.width - 1, Math.ceil(x + radius));
  const t = Math.max(p.y, Math.floor(y - radius)),
    b = Math.min(p.y + p.canvas.height - 1, Math.ceil(y + radius));
  for (let col = l; col <= r; col++)
    for (let row = t; row <= b; row++)
      if (
        (col - x) ** 2 + (row - y) ** 2 <= radius ** 2 &&
        contains(p, col, row)
      )
        return true;
  return false;
}

const fits = (items) =>
  items.length <= 256 &&
  items.reduce((sum, p) => sum + p.canvas.width * p.canvas.height, 0) <=
    8000000;
export function createPieces(pad, refresh, pause) {
  const history = [];
  let items = [],
    selected = new Set(),
    moving = false,
    drag = null,
    multi = false,
    picked = false;
  const paper = pad.canvas,
    frame = $("selection"),
    strip = $("pieces");
  const chosen = () => items.filter((_, i) => selected.has(i));
  function mark(rect = selected.size ? box(chosen()) : null) {
    frame.hidden = !moving || !rect;
    if (!moving || !rect) return;
    const { left, top, right, bottom } = rect;
    Object.assign(frame.style, {
      left: (left / W) * 100 + "%",
      top: (top / H) * 100 + "%",
      width: ((right - left) / W) * 100 + "%",
      height: ((bottom - top) / H) * 100 + "%",
    });
  }
  function sync() {
    mark();
    if (!moving) return;
    $("moveHint").textContent = !items.length
      ? "Draw a piece first."
      : selected.size
        ? (selected.size === 1
            ? "Drag the selected piece."
            : "Drag the selected pieces together.") + " Arrows nudge."
        : "Drag a piece or pick one below. Use Multi to move several.";
    $("multi").setAttribute("aria-pressed", multi);
    $("toFront").disabled = $("toBack").disabled =
      !selected.size || selected.size === items.length;
    for (const b of strip.children)
      b.setAttribute("aria-pressed", selected.has(+b.dataset.index));
  }
  function tray() {
    strip.replaceChildren();
    if (!moving) return;
    items.forEach((p, i) => {
      const b = document.createElement("button"),
        thumb = surface(72, 72);
      const scale = Math.min(66 / p.canvas.width, 66 / p.canvas.height),
        w = scale * p.canvas.width,
        h = scale * p.canvas.height;
      thumb.drawImage(p.canvas, (72 - w) / 2, (72 - h) / 2, w, h);
      b.dataset.index = i;
      b.title = "Piece " + (i + 1);
      b.setAttribute("aria-label", b.title);
      b.append(thumb.canvas);
      b.onclick = (e) => {
        if (drag) return;
        select(i, multi || e.shiftKey);
        picked = true;
        paper.focus({ preventScroll: true });
      };
      strip.append(b);
    });
    sync();
  }
  function select(i, add) {
    if (add && selected.has(i)) selected.delete(i);
    else {
      if (!add) selected.clear();
      if (i >= 0) selected.add(i);
    }
    sync();
  }
  function render(list = items) {
    pad.clearRect(0, 0, W, H);
    for (const p of list) pad.drawImage(p.canvas, p.x, p.y);
  }
  function commit(next, selection = []) {
    if (!fits(next)) {
      render();
      sync();
      notice("This drawing is full. Save a copy or undo a few pieces.");
      return;
    }
    const positionsOnly =
      items.length === next.length &&
      items.every((p, i) => p.canvas === next[i].canvas);
    history.push(items);
    if (history.length > 16) history.shift();
    items = next;
    selected = new Set(selection);
    render();
    if (positionsOnly) sync();
    else tray();
    refresh();
  }
  function undo() {
    if (!history.length || drag) return;
    items = history.pop();
    selected.clear();
    render();
    tray();
    refresh();
  }
  function add(ctx, erase) {
    const part = crop(ctx);
    if (!part) {
      render();
      return;
    }
    if (!erase) {
      commit([...items, part]);
      return;
    }
    const rect = box([part]);
    const next = items
      .map((p) => {
        if (
          p.x >= rect.right ||
          p.y >= rect.bottom ||
          p.x + p.canvas.width <= rect.left ||
          p.y + p.canvas.height <= rect.top
        )
          return p;
        const out = surface(p.canvas.width, p.canvas.height);
        out.drawImage(p.canvas, 0, 0);
        out.globalCompositeOperation = "destination-out";
        out.drawImage(part.canvas, part.x - p.x, part.y - p.y);
        return crop(out, p.x, p.y);
      })
      .filter(Boolean);
    commit(next);
  }
  function fill(x, y, colour) {
    // Fill in the piece's own coordinate system, including portions behind other pieces.
    const i = items.findLastIndex((p) => contains(p, x, y));
    const scratch = surface();
    if (i >= 0) {
      const p = items[i];
      scratch.drawImage(p.canvas, p.x, p.y);
      const image = scratch.getImageData(0, 0, W, H);
      if (bucket(image, x, y, colour)) {
        scratch.putImageData(image, 0, 0);
        const next = items.slice();
        next[i] = crop(scratch);
        commit(next);
        return true;
      }
    }
    // An enclosure made from several strokes gets a separate fill behind the outlines.
    const image = pad.getImageData(0, 0, W, H),
      original = image.data.slice();
    if (!bucket(image, x, y, colour)) return false;
    for (let n = 0; n < original.length; n += 4)
      if (original[n + 3] >= 128) image.data[n + 3] = 0;
    scratch.putImageData(image, 0, 0);
    const part = crop(scratch);
    if (!part) return false;
    commit([part, ...items]);
    return true;
  }
  function reorder(front) {
    if (!selected.size || drag) return;
    pause();
    const group = chosen(),
      rest = items.filter((_, i) => !selected.has(i));
    commit(
      front ? [...rest, ...group] : [...group, ...rest],
      group.map((_, i) => (front ? i + rest.length : i)),
    );
  }
  $("toFront").onclick = () => reorder(true);
  $("toBack").onclick = () => reorder(false);
  $("multi").onclick = () => {
    if (drag) return;
    multi = !multi;
    if (!multi && selected.size > 1) selected.clear();
    sync();
  };
  function setMoving(on) {
    cancel();
    picked = false;
    moving = on;
    selected.clear();
    multi = false;
    $("arrange").hidden = $("moveHint").hidden = !on;
    $("shuffle").hidden = on;
    document.querySelector(".colourBar").hidden = on;
    frame.hidden = true;
    tray();
  }
  function translate(dx, dy) {
    const rect = box(chosen());
    const x = clamp(Math.round(dx), -rect.left, W - rect.right),
      y = clamp(Math.round(dy), -rect.top, H - rect.bottom);
    if (!x && !y) return items;
    return items.map((p, i) =>
      selected.has(i) ? { ...p, x: p.x + x, y: p.y + y } : p,
    );
  }
  function begin(e, start) {
    if (drag || !e.isPrimary) return;
    paper.focus({ preventScroll: true });
    const [x, y] = start;
    // Prefer a selected thumbnail when its piece lies under another.
    let i =
      picked || selected.size > 1
        ? items.findLastIndex((p, k) => selected.has(k) && inside(p, x, y))
        : -1;
    const fromTray = picked && i >= 0;
    picked = false;
    if (i < 0) i = items.findLastIndex((p) => contains(p, x, y));
    if (i < 0) {
      const radius = Math.min(
        24,
        ((e.pointerType === "touch" ? 9 : 4) * W) / paper.clientWidth,
      );
      i = items.findLastIndex((p) => near(p, x, y, radius));
    }
    if (i < 0) {
      selected.clear();
      sync();
      return;
    }
    const toggle = selected.has(i) && (multi || e.shiftKey);
    if (!selected.has(i)) select(i, multi || e.shiftKey);
    drag = { id: e.pointerId, start, i, fromTray, toggle };
    paper.setPointerCapture(e.pointerId);
    paper.style.cursor = "grabbing";
  }
  function move(e, to, done = false) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = to[0] - drag.start[0],
      dy = to[1] - drag.start[1];
    const changed = Math.hypot(dx, dy) >= 3;
    const next = changed ? translate(dx, dy) : items;
    if (!done) {
      render(next);
      mark(box(next.filter((_, i) => selected.has(i))));
      return;
    }
    const { i, toggle } = drag;
    picked = drag.fromTray && !changed;
    drag = null;
    paper.style.cursor = "grab";
    if (next !== items) commit(next, selected);
    else {
      if (toggle && !changed) select(i, true);
      render();
      sync();
    }
  }
  function cancel(id) {
    if (!drag || (id !== undefined && drag.id !== id)) return false;
    drag = null;
    paper.style.cursor = "grab";
    render();
    sync();
    return true;
  }
  function nudge(e) {
    if (moving && drag && e.key === "Escape") return cancel();
    if (!moving || !selected.size || drag || e.ctrlKey || e.metaKey || e.altKey)
      return false;
    if (e.key === "Escape") {
      selected.clear();
      sync();
      return true;
    }
    const steps = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    if (!Object.hasOwn(steps, e.key)) return false;
    pause();
    const next = translate(
      ...steps[e.key].map((n) => n * (e.shiftKey ? 10 : 1)),
    );
    if (next !== items) commit(next, selected);
    return true;
  }
  function save() {
    return items.length > 1
      ? items.map(({ x, y, canvas }) => ({ x, y, png: canvas.toDataURL() }))
      : undefined;
  }
  async function load(records) {
    items = single(pad);
    if (!Array.isArray(records) || !records.length) return;
    if (records.length > 256) throw Error("Too many pieces");
    const next = [];
    for (const { x, y, png } of records) {
      if (
        !Number.isInteger(x) ||
        !Number.isInteger(y) ||
        x < 0 ||
        y < 0 ||
        typeof png !== "string" ||
        png.length > 2000000 ||
        !png.startsWith("data:image/png;base64,")
      )
        throw Error("Invalid piece");
      const img = await imageOf(png);
      if (x + img.width > W || y + img.height > H)
        throw Error("Invalid position");
      const ctx = surface(img.width, img.height);
      ctx.drawImage(img, 0, 0);
      next.push({ x, y, canvas: ctx.canvas });
      if (!fits(next)) throw Error("Drawing too large");
    }
    items = next;
  }
  return {
    render,
    add,
    fill,
    setMoving,
    begin,
    move,
    cancel,
    nudge,
    save,
    load,
    undo,
    canUndo: () => history.length > 0,
    replace: () => commit(single(pad)),
  };
}
