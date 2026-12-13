import { $ } from "./util";
import { saveBadge } from "./badge";
import { scene } from "./art";
import { adjacent, bands, deck, maze, problems, route } from "./puzzles";

function bigScreen() {
  const btn = $("expand");
  const set = (on) => {
    document.body.classList.toggle("big", on);
    document
      .querySelectorAll(
        "header,.intro,.sheet:not(.game),.levels,#learning,footer",
      )
      .forEach((el) => (el.inert = on));
    btn.setAttribute("aria-pressed", on);
    btn.querySelector("span").textContent = on ? "Exit" : "Big screen";
    if (on) $("game").scrollTop = 0;
  };
  const exit = () => {
    set(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  btn.onclick = async () => {
    if (document.body.classList.contains("big")) return exit();
    set(true);
    // The fixed layout also works in embedded browsers without a fullscreen API.
    if (document.fullscreenEnabled) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        /* Keep the viewport-sized layout. */
      }
    }
  };
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) set(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("big")) exit();
  });
}

const arrows = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const faces = ["★", "♥", "☀", "♦", "♣", "☾", "♫", "✿"];
const names = [
  "star",
  "heart",
  "sun",
  "diamond",
  "clover",
  "moon",
  "music",
  "flower",
];
const paint = [
  "#ffcf4e",
  "#ff98b8",
  "#ffad62",
  "#82ddfb",
  "#8ce9b9",
  "#bab0fe",
  "#f39aff",
  "#d8ed72",
];
const mascot =
  '<canvas width="480" height="480" class="mascot" aria-label="Your hero"></canvas>';
function hintFor({ a, op, b, answer }) {
  // Draw grouped counters. A crossed counter is a unit taken away.
  const groups = op === "×" || op === "÷";
  const total = op === "+" ? answer : op === "×" ? answer : a;
  const cols = groups ? (op === "×" ? b : answer) : Math.min(total, 10);
  const rows = Math.ceil(total / cols);
  const dots = Array.from({ length: total }, (_, i) => {
    const removed = op === "−" && i >= answer;
    const alternate = groups ? Math.floor(i / cols) % 2 : op === "+" && i >= a;
    const fill = removed ? "#ccc7dd" : alternate ? "#ffb445" : "#8973f7";
    return (
      '<g transform="translate(' +
      ((i % cols) + 0.5) +
      " " +
      (Math.floor(i / cols) + 0.5) +
      ')"><circle r=".38" fill="' +
      fill +
      '" stroke="#302949" stroke-width=".06"/>' +
      (removed
        ? '<path d="M-.35 .35L.35 -.35" stroke="#b61a50" stroke-width=".16"/>'
        : "") +
      "</g>"
    );
  }).join("");
  const label = {
    "+": "Count both colours together.",
    "−": "Count the dots left over.",
    "×":
      a + (a === 1 ? " row of " : " rows of ") + b + ". Count by " + b + "s.",
    "÷": b + " equal rows. How many in one row?",
  }[op];
  return (
    '<div class="model">' +
    label +
    '<svg viewBox="0 0 ' +
    cols +
    " " +
    rows +
    '" role="img" aria-label="' +
    label +
    '">' +
    dots +
    "</svg></div>"
  );
}
export function setupPlayground({
  hero,
  hasInk,
  tone,
  wakeAudio,
  snapshot,
  stopRun,
}) {
  bigScreen();
  const board = $("board"),
    hint = $("hint"),
    result = $("result"),
    band = $("band");
  const modes = [...$("games").children];
  let id = "run",
    timer,
    locked = false,
    handle = () => {},
    showHint = () => {},
    finished = false;
  const difficulty = { hop: 0, times: 0, maze: 0, pairs: 0 };
  const backgrounds = [];
  const say = (message) => ($("feedback").textContent = message);
  function progress(n, max, label = "") {
    $("progress").textContent = "★ " + n + " / " + max + label;
  }
  function wait(ms, callback) {
    locked = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      locked = false;
      callback();
    }, ms);
  }
  function updateHero() {
    if (id === "run") return;
    document.querySelectorAll(".mascot").forEach((c) => {
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(hero, 0, 0, c.width, c.height);
    });

    if (!hasInk()) {
      clearTimeout(timer);
      locked = true;
      hint.hidden = true;
      board.replaceChildren();
      say("Draw a hero or pick a starter.");
      $("progress").textContent = "★";
      result.hidden = false;
      result.innerHTML =
        '<p>Draw a hero first!</p><button id="toPaper" class="primary">Go to drawing pad</button>';
      $("toPaper").onclick = () => {
        if (document.body.classList.contains("big")) $("expand").click();
        $("paper").scrollIntoView({ block: "center" });
      };
    } else if ($("toPaper")) start();
  }
  function win(title, detail) {
    finished = locked = true;
    hint.hidden = true;
    [523, 659, 784, 1046].forEach((v, i) => tone(v, 0.22, i * 0.115));
    result.hidden = false;
    result.innerHTML =
      '<div class="prize">★ ★ ★</div>' +
      mascot +
      "<strong>" +
      title +
      "</strong><p>" +
      detail +
      '</p><div class="row"><button id="more" class="primary">Play again</button><button id="badge" class="outline">Save badge</button></div>';
    updateHero();
    $("badge").onclick = () => saveBadge(hero, id, difficulty[id]);
    $("more").onclick = start;
    $("more").focus({ preventScroll: true });
    say("Try another round or choose a different game!");
  }
  function maths() {
    const round = problems(id, difficulty[id]);
    let index = 0;
    function question() {
      const q = round[index];
      let showing = false;
      const sum = q.a + " " + q.op + " " + q.b;
      progress(index, 5);
      board.innerHTML =
        '<div class="question" aria-live="polite">' +
        sum +
        ' = ?</div><div class="jumper">' +
        mascot +
        '</div><div class="answers">' +
        q.choices
          .map(
            (v, i) =>
              '<button class="answer" style="--paint:' +
              paint[[0, 4, 1][i]] +
              '">' +
              v +
              "</button>",
          )
          .join("") +
        "</div>";
      const buttons = [...board.querySelectorAll(".answer")],
        jumper = board.querySelector(".jumper");
      updateHero();
      say("Pick the right number to make your hero jump!");
      hint.setAttribute("aria-pressed", false);
      showHint = () => {
        showing = !showing;
        if (showing) board.insertAdjacentHTML("beforeend", hintFor(q));
        else board.querySelector(".model")?.remove();
        jumper.hidden = showing;
        hint.setAttribute("aria-pressed", showing);
      };
      function choose(i) {
        const btn = buttons[i];
        if (locked || btn.disabled) return;
        wakeAudio();
        if (q.choices[i] !== q.answer) {
          tone(196);
          btn.disabled = true;
          say("Try again! The dots can help.");
          if (!showing) showHint();
          return;
        }
        if (showing) showHint();
        tone(660);
        tone(880, 0.15, 0.12);
        btn.classList.add("right");
        const shift = (i - 1) * 29;
        jumper.style.setProperty("--land", shift + "cqw");
        jumper.classList.add("jump");
        board.querySelector(".question").textContent = sum + " = " + q.answer;
        progress(++index, 5);
        say("You got it! " + sum + " = " + q.answer + ".");
        wait(1250, () => {
          if (index === 5)
            win("Five stars!", "You helped your hero solve all five!");
          else question();
        });
      }
      buttons.forEach((b, i) => (b.onclick = () => choose(i)));
      handle = (e) => {
        const k = e.key;
        if (["1", "2", "3"].includes(k)) {
          choose(+k - 1);
          return true;
        }
        const enabled = buttons.filter((b) => !b.disabled);
        if (arrows.includes(k)) {
          const old = enabled.indexOf(document.activeElement),
            d = ["ArrowDown", "ArrowRight"].includes(k) ? 1 : -1;
          enabled[
            old < 0
              ? d === 1
                ? 0
                : enabled.length - 1
              : (old + d + enabled.length) % enabled.length
          ].focus({ preventScroll: true });
          return true;
        }
      };
    }
    question();
  }
  function trail() {
    const { width, height, links, stars } = maze(difficulty[id]);
    let pos = 0,
      score = 0,
      steps = 0,
      from = null;
    const x = (n) => n % width,
      y = (n) => Math.floor(n / width);
    const tiles = links
      .map((edges, n) => {
        const [u, r, d, l] = adjacent(n, width, height);
        const border = [u, r, d, l]
          .map((side) => (edges.includes(side) ? "0" : "var(--wall)"))
          .join(" ");
        return (
          '<button tabindex="-1" aria-label="Tile ' +
          (x(n) + 1) +
          ", " +
          (y(n) + 1) +
          '" style="border-width:' +
          border +
          '">' +
          (stars.includes(n) ? "<span>★</span>" : "") +
          "</button>"
        );
      })
      .join("");
    board.innerHTML =
      '<div class="lab" style="--w:' +
      width +
      ";--h:" +
      height +
      '">' +
      tiles +
      mascot +
      '</div><div class="pad">' +
      ["↑", "→", "↓", "←"]
        .map(
          (arrow, i) =>
            '<button aria-label="Move ' +
            arrows[i].slice(5).toLowerCase() +
            '">' +
            arrow +
            "</button>",
        )
        .join("") +
      "</div>";
    const lab = board.querySelector(".lab"),
      player = lab.querySelector(".mascot");
    const cells = [...lab.querySelectorAll("button")];
    updateHero();
    function draw() {
      cells.forEach((c, i) => {
        c.classList.remove("help");
        c.classList.toggle("here", i === pos);
        c.classList.toggle("near", links[pos].includes(i));
      });
      player.style.left = (x(pos) * 100) / width + "%";
      player.style.top = (y(pos) * 100) / height + "%";
      progress(score, 3);
    }
    say("Collect all 3 stars. Swipe, tap a path or use the arrows.");
    function move(next) {
      if (locked) return;
      wakeAudio();
      if (!links[pos].includes(next)) {
        say("Try a highlighted tile next to your hero.");
        return;
      }
      cells[pos].classList.add("visited");
      pos = next;
      steps++;
      if (stars[score] === pos) {
        score++;
        cells[pos].replaceChildren();
        tone(740);
        say(score === 3 ? "All three stars!" : "Great find! Keep exploring.");
      } else {
        tone(280, 0.045);
        say("Find the next star!");
      }
      draw();
      if (score === 3)
        wait(400, () =>
          win("Maze master!", "You found all 3 stars in " + steps + " moves."),
        );
    }
    const go = (d) => move(adjacent(pos, width, height)[d]);
    cells.forEach(
      (cell, i) =>
        (cell.onclick = () => {
          if (i !== pos) move(i);
        }),
    );
    board
      .querySelectorAll(".pad button")
      .forEach((b, i) => (b.onclick = () => go(i)));
    lab.onpointerdown = (e) => {
      from = [e.clientX, e.clientY];
      lab.setPointerCapture(e.pointerId);
    };
    lab.onpointerup = (e) => {
      if (!from) return;
      const dx = e.clientX - from[0],
        dy = e.clientY - from[1];
      from = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= 15)
        go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
      else {
        const tile = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest(".lab button");
        if (tile && cells.indexOf(tile) !== pos) move(cells.indexOf(tile));
      }
    };
    lab.onpointercancel = () => (from = null);
    showHint = () => {
      const next = route(links, pos, stars[score])[1];
      cells[next].classList.add("help");
      say("Follow the purple tile toward the next star.");
    };
    handle = (e) => {
      const dir = arrows.indexOf(e.key);
      if (dir >= 0) {
        go(dir);
        return true;
      }
    };
    draw();
  }
  function twins() {
    const cards = deck(difficulty[id]),
      cols = cards.length === 6 ? 3 : 4;
    let first = null,
      count = 0,
      turns = 0;
    progress(0, cards.length / 2);
    say("Flip two cards. Match your hero’s symbols!");
    board.innerHTML =
      '<div class="deck" style="--w:' +
      cols +
      ";--h:" +
      cards.length / cols +
      '">' +
      cards
        .map(
          (v, i) =>
            '<button class="card" aria-label="Card ' +
            (i + 1) +
            '" style="--paint:' +
            paint[v] +
            '"><span class="back">?</span><span class="front">' +
            mascot +
            "<b>" +
            faces[v] +
            "</b></span></button>",
        )
        .join("") +
      "</div>";
    const buttons = [...board.querySelectorAll(".card")];
    updateHero();
    function flip(i, visible) {
      buttons[i].classList.toggle("open", visible);
      buttons[i].setAttribute(
        "aria-label",
        "Card " + (i + 1) + (visible ? " " + names[cards[i]] : ""),
      );
    }
    function reveal(i) {
      if (locked || i === first || buttons[i].classList.contains("found"))
        return;
      wakeAudio();
      tone(360);
      flip(i, true);
      if (first === null) {
        first = i;
        say("Find the other " + names[cards[i]] + "!");
        return;
      }
      const prev = first;
      first = null;
      turns++;
      if (cards[i] === cards[prev]) {
        for (const n of [i, prev]) {
          buttons[n].classList.add("found");
          buttons[n].setAttribute("aria-disabled", "true");
        }
        progress(++count, cards.length / 2);
        tone(840, 0.14, 0.09);
        say("A pair! Keep going.");
        if (count === cards.length / 2)
          wait(620, () =>
            win("Twin champion!", count + " pairs in " + turns + " turns."),
          );
      } else {
        say("Different symbols. Remember where they are!");
        wait(1050, () => {
          flip(prev, false);
          flip(i, false);
        });
      }
    }
    buttons.forEach((b, i) => (b.onclick = () => reveal(i)));
    showHint = () => {
      const rest = buttons
        .map((_, i) => i)
        .filter((i) => !buttons[i].classList.contains("open"));
      rest.forEach((i) => flip(i, true));
      say("Take a peek and remember the symbols.");
      wait(1850, () => rest.forEach((i) => flip(i, false)));
    };
    handle = (e) => {
      const d = arrows.indexOf(e.key);
      if (d < 0) return;
      const i = buttons.indexOf(document.activeElement);
      const next = i < 0 ? 0 : (adjacent(i, cols, cards.length / cols)[d] ?? i);
      buttons[next].focus({ preventScroll: true });
      return true;
    };
  }
  function start() {
    clearTimeout(timer);
    locked = finished = false;
    result.hidden = true;
    result.replaceChildren();
    hint.hidden = false;
    hint.removeAttribute("aria-pressed");
    board.replaceChildren();
    handle = () => {};
    showHint = () => {};
    if (id === "run") return;
    if (!hasInk()) {
      updateHero();
      return;
    }
    if (id === "maze") trail();
    else if (id === "pairs") twins();
    else maths();
  }
  function choose(next) {
    if (next === id && modes.every((b) => b.hasAttribute("aria-pressed")))
      return;
    stopRun();
    id = next;
    const playing = id === "run";
    $("game").dataset.mode = id;
    for (const b of modes)
      b.setAttribute("aria-pressed", b.dataset.game === id);
    $("runner").hidden =
      $("co").hidden =
      $("edit").hidden =
      document.querySelector(".levels").hidden =
        !playing;
    $("learn").hidden = playing;
    if (!playing) {
      const i = { maze: 0, hop: 0, times: 1, pairs: 2 }[id];
      backgrounds[i] ??= scene({ holes: [], ledges: [] }, i);
      $("scenery").getContext("2d").drawImage(backgrounds[i], 0, 0);
      band.innerHTML = bands[id]
        .map((label, n) => '<option value="' + n + '">' + label + "</option>")
        .join("");
      band.value = difficulty[id];
    }
    start();
  }
  modes.forEach((b) => (b.onclick = () => choose(b.dataset.game)));
  document.querySelectorAll("[data-try]").forEach((link) => {
    const tab = modes.find((b) => b.dataset.game === link.dataset.try);
    link.onclick = () => {
      if (location.hash === "#learning")
        history.replaceState(null, "", "#game");
      choose(tab.dataset.game);
      tab.focus({ preventScroll: true });
      $("game").scrollIntoView({ block: "center" });
    };
  });
  band.onchange = () => {
    difficulty[id] = Number(band.value);
    start();
    band.blur();
  };
  $("again").onclick = start;
  hint.onclick = () => {
    if (!locked) showHint();
  };
  addEventListener("keydown", (e) => {
    if (
      id === "run" ||
      $("dialog").open ||
      $("learning").contains(e.target) ||
      e.target === $("why") ||
      e.target.tagName === "SELECT" ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      finished
    )
      return;
    if (locked) {
      if (arrows.includes(e.key)) e.preventDefault();
      return;
    }
    if (handle(e)) e.preventDefault();
  });
  const saved =
    modes.find((b) => b.dataset.game === snapshot?.mode)?.dataset.game || "run";
  if (saved !== "run" && [0, 1, 2].includes(snapshot?.band))
    difficulty[saved] = snapshot.band;
  choose(saved);
  return {
    updateHero,
    selection: () => ({ mode: id, band: difficulty[id] ?? 0 }),
  };
}
