import { $, notice } from "./util";
import { bucket, rgb } from "./ink";
import { inks } from "./art";

function shape(ctx, kind, start, end, solid) {
  const [x0, y0] = start,
    [x1, y1] = end;
  const x = (x0 + x1) / 2,
    y = (y0 + y1) / 2,
    rx = Math.abs(x1 - x0) / 2,
    ry = Math.abs(y1 - y0) / 2;
  ctx.beginPath();
  if (kind === "line") {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  if (kind === "rect") ctx.rect(x0, y0, x1 - x0, y1 - y0);
  if (kind === "oval") ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (kind === "triangle") {
    ctx.moveTo(x, y - ry);
    ctx.lineTo(x + rx, y + ry);
    ctx.lineTo(x - rx, y + ry);
    ctx.closePath();
  }
  if (kind === "star") {
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5,
        scale = i % 2 ? 0.47 : 1;
      ctx.lineTo(
        x + Math.sin(angle) * rx * scale,
        y - Math.cos(angle) * ry * scale,
      );
    }
    ctx.closePath();
  }
  if (kind === "heart") {
    ctx.moveTo(x, y + ry);
    ctx.bezierCurveTo(
      x - 2 * rx,
      y - 0.36 * ry,
      x - 0.56 * rx,
      y - 1.8 * ry,
      x,
      y - 0.61 * ry,
    );
    ctx.bezierCurveTo(
      x + 0.56 * rx,
      y - 1.8 * ry,
      x + 2 * rx,
      y - 0.36 * ry,
      x,
      y + ry,
    );
    ctx.closePath();
  }
  if (solid && kind !== "line") ctx.fill();
  else ctx.stroke();
}
export function drawingTools(pad, { pause, refresh, remember, xy }) {
  const paper = pad.canvas;
  let ink = inks[0],
    gesture = null,
    tool = "pen",
    kind = "oval";
  const tools = [...document.querySelectorAll("[data-tool]")];
  const shapes = [...document.querySelectorAll("[data-shape]")];
  function choose(name) {
    tool = name;
    for (const b of tools)
      b.setAttribute("aria-pressed", name === b.dataset.tool);
    for (const b of shapes)
      b.setAttribute("aria-pressed", kind === b.dataset.shape);
    $("shapes").hidden = name !== "shape";
    $("solid").disabled = kind === "line";
    $("shapeHint").textContent =
      kind === "line"
        ? "Drag to draw a line."
        : "Drag to size a shape or tap to stamp it.";
    $("paintHint").hidden = name !== "fill";
    $("weight").hidden =
      name === "fill" ||
      (name === "shape" && $("solid").checked && kind !== "line");
    paper.style.cursor = name === "fill" ? "cell" : "crosshair";
  }
  tools.forEach((b) => (b.onclick = () => choose(b.dataset.tool)));
  shapes.forEach(
    (b) =>
      (b.onclick = () => {
        kind = b.dataset.shape;
        choose("shape");
      }),
  );
  $("solid").onchange = () => choose("shape");
  function colour(hex) {
    ink = hex;
    if (tool === "erase") choose("pen");
    Array.from($("palette").children).forEach((b, i) =>
      b.setAttribute("aria-pressed", inks[i] === hex),
    );
    const custom = !inks.includes(hex);
    $("pickColour").classList.toggle("selected", custom);
    $("pickColour").style.setProperty("--colour", hex);
  }
  inks.forEach((hex, i) => {
    const b = document.createElement("button");
    b.setAttribute(
      "aria-label",
      ["Black", "Orange", "Yellow", "Pink", "Green", "Purple", "White"][i],
    );
    b.style.background = hex;
    b.onclick = () => colour(hex);
    $("palette").append(b);
  });
  $("customColour").oninput = (e) => colour(e.target.value);
  $("customColour").onclick = (e) => colour(e.target.value);
  $("size").oninput = (e) =>
    ($("brushSize").textContent = e.target.value + " px");
  function reset() {
    choose("pen");
    colour(inks[0]);
  }
  reset();
  const point = (e) => xy(e, paper, 600, 500);
  paper.onpointerdown = (e) => {
    if (gesture || e.button !== 0) return;
    pause();
    const start = point(e);
    const before = pad.getImageData(0, 0, 600, 500);
    if (tool === "fill") {
      const data = pad.getImageData(0, 0, 600, 500);
      if (!bucket(data, ...start, rgb(ink)))
        return notice(
          "Tap inside a closed shape. Check for gaps in the outline.",
        );
      remember(before);
      pad.putImageData(data, 0, 0);
      refresh();
      return;
    }
    paper.setPointerCapture(e.pointerId);
    gesture = {
      id: e.pointerId,
      mode: tool,
      kind,
      start,
      before,
      solid: $("solid").checked,
      previous: start,
    };
    pad.save();
    pad.lineCap = pad.lineJoin = "round";
    pad.strokeStyle = pad.fillStyle = ink;
    pad.lineWidth = Number($("size").value);
    pad.globalCompositeOperation =
      tool === "erase" ? "destination-out" : "source-over";
    paint(e);
  };
  function paint(e) {
    if (!gesture || gesture.id !== e.pointerId) return;
    const g = gesture,
      to = point(e);
    if (g.mode === "shape") {
      pad.putImageData(g.before, 0, 0);
      let [a, b] = [g.start, to];
      if (Math.hypot(to[0] - a[0], to[1] - a[1]) < 6) {
        const x = Math.min(520, Math.max(80, a[0])),
          y = Math.min(420, Math.max(80, a[1]));
        a = [x - 70, y - 70];
        b = [x + 70, y + 70];
        if (g.kind === "line") a[1] = b[1] = y;
      }
      shape(pad, g.kind, a, b, g.solid);
    } else {
      pad.beginPath();
      pad.moveTo(...g.previous);
      pad.lineTo(to[0] + 0.05, to[1]);
      pad.stroke();
      g.previous = to;
    }
  }
  function finish(e, commit) {
    if (!gesture || gesture.id !== e.pointerId) return;
    if (commit) paint(e);
    pad.restore();
    if (commit) remember(gesture.before);
    else pad.putImageData(gesture.before, 0, 0);
    gesture = null;
    refresh();
  }
  paper.onpointermove = paint;
  paper.onpointerup = (e) => finish(e, true);
  paper.onlostpointercapture = paper.onpointercancel = (e) => finish(e, false);
  const studio = paper.closest(".sheet");
  addEventListener("keydown", (e) => {
    if (
      e.defaultPrevented ||
      e.isComposing ||
      !(e.ctrlKey || e.metaKey) ||
      e.shiftKey ||
      e.altKey ||
      e.key.toLowerCase() !== "z" ||
      $("dialog").open ||
      studio.inert ||
      e.target.isContentEditable ||
      e.target.matches("input, textarea, select") ||
      (e.target !== document.body && !studio.contains(e.target))
    )
      return;
    e.preventDefault();
    if (e.repeat) return;
    // Cancel the stroke under the pointer before touching committed history.
    if (gesture) finish({ pointerId: gesture.id }, false);
    else $("undo").click();
  });
  return reset;
}
