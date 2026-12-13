import "./style.css";
import "./learn.css";
import "./about.css";
import { setupPlayground } from "./learn";
import {
  createIcons,
  PencilLine,
  CircleHelp,
  Volume2,
  Download,
  Undo2,
  Trash2,
  Shuffle,
  Brush,
  Eraser,
  Pencil,
  ImageUp,
  Users,
  Hammer,
  RotateCcw,
  Maximize,
  Flag,
  Calculator,
  X,
  Route,
  Copy,
  Lightbulb,
  ArrowDown,
  ArrowRight,
} from "lucide";
import {
  $,
  modal,
  notice,
  standalone,
  snapshot,
  imageOf,
  fileData,
  clamp,
} from "./util";
import { starter, render, inks, scene } from "./art";
import { bounds, cutPaper, worlds, validate, tick, fresh } from "./game";
createIcons({
  icons: {
    PencilLine,
    CircleHelp,
    Volume2,
    Download,
    Undo2,
    Trash2,
    Shuffle,
    Brush,
    Eraser,
    Pencil,
    ImageUp,
    Users,
    Hammer,
    RotateCcw,
    Maximize,
    Flag,
    Calculator,
    X,
    Route,
    Copy,
    Lightbulb,
    ArrowDown,
    ArrowRight,
  },
});
const paper = $("paper"),
  pad = paper.getContext("2d", { willReadFrequently: true }),
  hero = document.createElement("canvas"),
  world = $("world"),
  ctx = world.getContext("2d");
// Use logical sprite coordinates at triple resolution for large displays and badges.
hero.width = hero.height = 480;
hero.getContext("2d").scale(3, 3);
ctx.scale(2, 2);
const previews = worlds.map(scene),
  keys = new Set(),
  undos = [];
let playground;
let level = 0,
  custom = [[], [], []],
  two = false,
  active = false,
  editing = false,
  ink = 0,
  eraser = false,
  mark = 0,
  hasInk = false,
  ghost = null,
  origin = null,
  drawing = false,
  state = fresh(),
  audio,
  sound = true,
  acc = 0,
  then = 0;
const tip = (s) => ($("tip").textContent = s);
function tone(hz, d = 0.1, delay = 0) {
  if (!sound || !audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    at = audio.currentTime + delay;
  osc.frequency.setValueAtTime(hz, at);
  osc.frequency.exponentialRampToValueAtTime(hz * 1.35, at + d);
  gain.gain.setValueAtTime(0.07, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + d);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + d);
}
function remember() {
  undos.push(pad.getImageData(0, 0, 600, 500));
  if (undos.length > 16) undos.shift();
}
function refresh() {
  const b = bounds(pad.getImageData(0, 0, 600, 500).data, 600, 500);
  const c = hero.getContext("2d");
  c.clearRect(0, 0, 160, 160);
  hasInk = !!b;
  if (b) {
    const ratio = 150 / Math.max(b[2], b[3]),
      w = b[2] * ratio,
      h = b[3] * ratio;
    c.drawImage(paper, ...b, (160 - w) / 2, 155 - h, w, h);
  }
  $("undo").disabled = !undos.length;
  const little = $("littleHero").getContext("2d");
  little.clearRect(0, 0, 480, 480);
  little.drawImage(hero, 0, 0);
  $("littleHero").hidden = !hasInk;
  playground?.updateHero();
}
function setInk(i) {
  ink = i;
  eraser = false;
  $("erase").setAttribute("aria-pressed", "false");
  Array.from($("palette").children).forEach((b, j) =>
    b.setAttribute("aria-pressed", String(i === j)),
  );
}
inks.forEach((color, i) => {
  const b = document.createElement("button");
  b.setAttribute(
    "aria-label",
    ["Black", "Orange", "Yellow", "Pink", "Green", "Purple", "White"][i],
  );
  b.style.background = color;
  b.onclick = () => setInk(i);
  $("palette").append(b);
});
setInk(0);
const xy = (e, node, w, h) => {
  const r = node.getBoundingClientRect();
  return [
    ((e.clientX - r.left) * w) / r.width,
    ((e.clientY - r.top) * h) / r.height,
  ];
};
paper.onpointerdown = (e) => {
  if (drawing) return;
  pause();
  remember();
  paper.setPointerCapture(e.pointerId);
  drawing = true;
  pad.beginPath();
  pad.moveTo(...xy(e, paper, 600, 500));
  paint(e);
};
function paint(e) {
  if (!drawing) return;
  pad.lineCap = pad.lineJoin = "round";
  pad.strokeStyle = inks[ink];
  pad.lineWidth = +$("size").value;
  pad.globalCompositeOperation = eraser ? "destination-out" : "source-over";
  const [x, y] = xy(e, paper, 600, 500);
  pad.lineTo(x + 0.05, y);
  pad.stroke();
  pad.beginPath();
  pad.moveTo(x, y);
}
paper.onpointermove = paint;
paper.onlostpointercapture = () => {
  drawing = false;
  pad.globalCompositeOperation = "source-over";
  refresh();
};
$("erase").onclick = () => {
  eraser = !eraser;
  $("erase").setAttribute("aria-pressed", eraser);
};
$("undo").onclick = () => {
  if (undos.length) {
    pad.putImageData(undos.pop(), 0, 0);
    refresh();
  }
};
$("shuffle").onclick = () => {
  remember();
  starter(pad, ++mark % 3);
  refresh();
  reset();
};
$("draw").onclick = $("clear").onclick = () => {
  remember();
  pad.clearRect(0, 0, 600, 500);
  setInk(0);
  refresh();
  reset();
  notice("Draw on the dotted paper. Your hero will appear in the game.");
};
$("upload").onclick = () => {
  pause();
  $("file").click();
};
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 15e6
    )
      throw Error();
    const img = await imageOf(await fileData(file));
    modal(
      '<h2>Cut out your hero</h2><p>Use a drawing on plain, light paper. Adjust the slider until the paper disappears and your lines stay visible.</p><canvas width="600" height="500" id="preview"></canvas><label>Paper removal <input id="amount" type="range" min="0" max="160" value="50"></label><button class="primary" id="apply">Use my drawing</button>',
    );
    const c = $("preview").getContext("2d", { willReadFrequently: true }),
      s = Math.min(590 / img.width, 490 / img.height);
    function clean() {
      c.clearRect(0, 0, 600, 500);
      c.drawImage(
        img,
        (600 - s * img.width) / 2,
        (500 - s * img.height) / 2,
        s * img.width,
        s * img.height,
      );
      const data = c.getImageData(0, 0, 600, 500);
      cutPaper(data.data, 600, 500, 256 - Number($("amount").value));
      c.putImageData(data, 0, 0);
      $("apply").disabled = !bounds(data.data, 600, 500);
    }
    clean();
    $("amount").oninput = clean;
    $("apply").onclick = () => {
      remember();
      pad.clearRect(0, 0, 600, 500);
      pad.drawImage($("preview"), 0, 0);
      refresh();
      reset();
      $("dialog").close();
    };
  } catch {
    notice("Choose a PNG, JPEG or WebP under 15 MB.");
  }
};
function controls() {
  $("go").textContent = editing
    ? "Done editing"
    : state.won
      ? "Next world →"
      : active
        ? "Ⅱ Pause"
        : state.ticks
          ? "▶ Resume"
          : "▶ Play now";
  $("co").querySelector("span").textContent = two ? "2 players" : "1 player";
  $("co").setAttribute("aria-pressed", two);
  $("builder").hidden = !editing;
  $("edit").querySelector("span").textContent = editing
    ? "Finish"
    : "Edit level";
  $("outcome").hidden = !state.won;
  world.style.cursor = editing ? "crosshair" : "default";
  tip(
    editing
      ? "Drag across the sky to add a platform. Your drawing helps the heroes jump higher."
      : state.won
        ? "All three stars! Play the next world or save this game for a friend."
        : two
          ? "Two players, one keyboard. P1 uses arrows. P2 uses A, D and W. Share the stars!"
          : "Collect all 3 stars, then reach the flag. Move with ← → and jump with Space.",
  );
}
function reset() {
  active = false;
  state = fresh(two);
  ghost = origin = null;
  keys.clear();
  controls();
  Array.from($("levels").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", level === i),
  );
}
function pause() {
  active = false;
  keys.clear();
  controls();
}
function wakeAudio() {
  if (!audio && window.AudioContext) audio = new AudioContext();
  audio?.resume();
}
function play() {
  if (editing) {
    editing = false;
    reset();
    return;
  }
  if (!hasInk) {
    notice("Draw a hero first, or press shuffle for a starter.");
    return;
  }
  wakeAudio();
  if (state.won) {
    level = (level + 1) % 3;
    reset();
  }
  active = true;
  controls();
  world.focus({ preventScroll: true });
  tone(392);
  if (innerWidth < 810 && !document.body.classList.contains("big"))
    $("game").scrollIntoView({ block: "center" });
}
$("go").onclick = () => (active ? pause() : play());
$("co").onclick = () => {
  two = !two;
  reset();
};
$("reset").onclick = reset;
$("edit").onclick = () => {
  editing = !editing;
  reset();
};
$("remove").onclick = () => custom[level].pop();
$("wipe").onclick = () => (custom[level] = []);
world.onpointerdown = (e) => {
  if (!editing) return;
  world.setPointerCapture(e.pointerId);
  origin = xy(e, world, 800, 460);
};
world.onpointermove = (e) => {
  if (origin) {
    const x = clamp(xy(e, world, 800, 460)[0], 0, 800),
      a = clamp(Math.round(origin[0]), 0, 800);
    ghost = [
      Math.floor(Math.min(a, x)),
      clamp(Math.round(origin[1]), 65, 367),
      Math.floor(Math.abs(x - a)),
    ];
  }
};
world.onpointerup = () => {
  if (ghost && ghost[2] >= 20 && custom[level].length < 16)
    custom[level].push(ghost);
  else if (editing)
    notice("Drag a longer line. Up to 16 extra platforms per world.");
  origin = ghost = null;
};
world.onpointercancel = () => (origin = ghost = null);
worlds.forEach((v, i) => {
  const b = document.createElement("button"),
    im = new Image();
  im.src = previews[i].toDataURL("image/jpeg", 0.6);
  im.alt = "";
  b.append(im, v.name);
  b.onclick = () => {
    editing = false;
    level = i;
    reset();
  };
  $("levels").append(b);
});
function key(k) {
  if (editing || state.won || $("dialog").open) return;
  if (!active) play();
  if (active) keys.add(k);
}
addEventListener("keydown", (e) => {
  if (
    $("dialog").open ||
    $("learning").contains(e.target) ||
    e.target === $("why") ||
    ["INPUT", "SELECT"].includes(e.target.tagName) ||
    $("runner").hidden
  )
    return;
  if (e.code === "Escape") {
    pause();
    return;
  }
  if (
    [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "KeyA",
      "KeyD",
      "KeyW",
      "Space",
    ].includes(e.code) &&
    !(e.code === "Space" && e.target.tagName === "BUTTON" && !active)
  ) {
    e.preventDefault();
    if (!e.repeat) key(e.code);
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", pause);
document.querySelectorAll("[data-key]").forEach((b) => {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    key(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
});
$("sound").onclick = () => {
  sound = !sound;
  $("sound").setAttribute("aria-pressed", sound);
  notice(sound ? "Sound on" : "Sound off");
};
$("why").onclick = pause;
$("guide").onclick = () => {
  pause();
  modal(
    "<h2>From paper to playground</h2><ol><li>Play with the cat, shuffle for another starter, or choose Draw new. You can also upload a photo of an original drawing on light paper.</li><li>Choose Star Run, Number Hop, Times Trail, Star Maze or Twin Hunt. Big screen opens just the playground. Use Exit or Esc to return.</li><li>In the maths games, choose an answer or use the arrow keys and Enter. Try Hint and choose a difficulty below the game. Finish a maths or puzzle round to save a badge with your drawing. In Star Maze, collect the stars in order with the arrows or swipe. In Twin Hunt, match the symbols on your heroes.</li><li>In Star Run, move with ← and →. Jump with Space or ↑. On a phone, hold a direction and tap Jump with your other thumb.</li><li>Collect all three stars and run to the pink flag. A fall keeps your stars.</li><li>Use Edit level to draw extra platforms. Switch to 2 players for a friend on the same keyboard using A, D and W.</li><li>Save game downloads a playable HTML file with the drawing and levels. Share it only if you have permission to share the artwork.</li></ol>",
  );
};
$("share").onclick = () => {
  pause();
  if (!hasInk) return notice("Draw a hero to save a game.");
  standalone(
    {
      level,
      custom,
      two,
      ...playground.selection(),
      drawing: paper.toDataURL(),
    },
    "DrawAlive",
  );
  notice("Your game file includes your hero and all five games.");
};
let oldClock = "",
  oldScore = -1;
function frame(t) {
  if ($("runner").hidden) {
    then = t;
    requestAnimationFrame(frame);
    return;
  }
  acc += Math.min(90, t - then);
  then = t;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (active) {
      const ev = tick(state, worlds[level], custom[level], [
        [
          +keys.has("ArrowRight") - +keys.has("ArrowLeft"),
          keys.has("Space") || keys.has("ArrowUp"),
        ],
        [+keys.has("KeyD") - +keys.has("KeyA"), keys.has("KeyW")],
      ]);
      for (const e of ev) {
        if (e === "jump") tone(260);
        if (e === "fall") tone(95);
        if (e === "star") tone(870);
        if (e === "win") {
          active = false;
          $("outcome").textContent = "★ ★ ★  You did it!";
          [523, 659, 784, 1046].forEach((n, i) => tone(n, 0.23, i * 0.1));
          controls();
        }
      }
    }
  }
  const n = state.stars.filter(Boolean).length,
    s = Math.floor(state.ticks / 60);
  if (oldScore !== n) {
    oldScore = n;
    $("score").textContent = "★ " + n + " / 3";
    if (n === 3 && active)
      tip("All stars collected! Head to the green flag on the right.");
  }
  if (oldClock !== s) {
    oldClock = s;
    $("clock").textContent =
      Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  render(
    ctx,
    previews[level],
    state,
    worlds[level],
    custom[level],
    hero,
    t,
    ghost,
  );
  requestAnimationFrame(frame);
}
starter(pad);
if (snapshot) {
  try {
    validate(snapshot);
    const im = await imageOf(snapshot.drawing);
    pad.clearRect(0, 0, 600, 500);
    pad.drawImage(im, 0, 0);
    level = snapshot.level;
    custom = snapshot.custom;
    two = !!snapshot.two;
  } catch {
    notice("Could not read that game. Loaded a starter.");
  }
}
refresh();
reset();
playground = setupPlayground({
  hero,
  hasInk: () => hasInk,
  tone,
  wakeAudio,
  snapshot,
  stopRun: () => {
    if (editing) {
      editing = false;
      reset();
    } else pause();
  },
});
requestAnimationFrame(frame);
