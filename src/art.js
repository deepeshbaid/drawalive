export const inks = [
  "#282541",
  "#ff7541",
  "#ffbf27",
  "#f96698",
  "#26bba0",
  "#6560e9",
  "#ffffff",
];
export function starter(c, id = 0) {
  c.clearRect(0, 0, 600, 500);
  c.save();
  c.scale(2, 2);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.lineWidth = 5;
  c.strokeStyle = inks[0];
  function shape(d, color, outline = true) {
    const p = new Path2D(d);
    if (color) {
      c.fillStyle = color;
      c.fill(p);
    }
    if (outline) c.stroke(p);
  }
  function dot(x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = color;
    c.fill();
  }
  if (id === 0) {
    shape(
      "M207 167 Q252 166 245 123 C241 97 275 103 273 137 Q270 199 211 192Z",
      "#ff883b",
    );
    shape(
      "M105 158 Q69 155 62 185 C61 208 87 199 103 192 L100 218 Q114 238 137 220 L145 211 L166 212 Q190 239 207 219 L203 189 Q244 207 241 181 Q236 166 202 152Z",
      "#ff943f",
    );
    shape(
      "M124 211 Q139 171 170 186 L185 212 Q158 208 124 211",
      "#fff9ea",
      false,
    );
    shape(
      "M175 144 Q225 145 245 170 L226 175 L229 193 Q196 183 167 164Z",
      "#31c6aa",
    );
    shape("M92 145 Q146 125 210 141 L207 166 Q150 181 96 162Z", "#2fc8aa");
    shape(
      "M76 83 Q65 26 81 25 Q111 27 130 49 Q155 42 176 49 Q213 17 221 26 Q230 34 224 84 C248 130 219 156 161 155 C95 158 46 140 76 83Z",
      "#ff973f",
    );
    shape("M82 66 L82 38 L107 52Z M198 51 L214 39 L216 67Z", "#ffccb0", false);
    shape(
      "M101 133 C97 108 130 101 151 110 C180 99 217 123 189 142 Q139 166 101 133",
      "#fff8df",
      false,
    );
    shape(
      "M136 51L140 67 M156 49L156 63 M175 52 L172 67 M69 112L52 107 M72 121L52 125 M231 110L251 105 M230 120L250 123",
    );
  } else if (id === 1) {
    shape(
      "M91 190Q69 220 117 217L145 200L166 206Q232 238 208 191 C267 177 244 48 179 59 Q164 83 124 58 C62 40 41 178 91 190Z",
      "#75d799",
    );
    shape(
      "M95 104C40 98 57 36 97 36Q130 35 131 76 M171 71C173 18 245 26 241 74Q236 104 210 109",
      "#75d799",
    );
    shape(
      "M116 157 L116 184 M185 157L185 185 M78 161L90 181 M221 160 L211 181",
    );
  } else {
    shape(
      "M70 148Q19 93 87 98 C101 10 192 8 211 96 Q269 90 234 148 L197 204 L159 187 L123 207Z",
      "#a9a5ff",
    );
    shape("M111 53 Q150 21 194 66L198 85 Q150 55 111 78Z", "#fc82ac");
    shape("M130 175 L156 159 L175 175L155 196Z", "#ffde57");
  }
  for (const x of [111, 192]) {
    dot(x, 98, 8, inks[0]);
    dot(x + 2, 95, 2.7, "white");
    dot(x + (x < 150 ? -11 : 11), 116, 7.5, "#ff8060");
  }
  shape("M139 119 Q146 130 152 117 Q159 130 166 119");
  dot(152, 113, 4, inks[0]);
  c.restore();
}
function ellipse(c, x, y, a, b, fill, stroke = "", w = 3) {
  c.beginPath();
  c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
}
export function star(c, x, y, r) {
  c.beginPath();
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5 - Math.PI / 2,
      d = r * (j % 2 ? 0.56 : 1);
    c.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
  }
  c.closePath();
  c.fillStyle = "#ffda45";
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = "#fffcec";
  c.stroke();
  c.strokeStyle = "#8f5319";
  c.lineWidth = 2;
  c.stroke();
  if (r >= 14) {
    ellipse(c, x - 3, y, 1.4, 2.4, "#503821");
    ellipse(c, x + 3, y, 1.4, 2.4, "#503821");
  }
}
export function scene(level, i) {
  const bg = document.createElement("canvas");
  bg.width = 1600;
  bg.height = 920;
  const c = bg.getContext("2d");
  c.scale(2, 2);
  c.lineJoin = "round";
  c.lineCap = "round";
  const [top, bottom, far, mid, near, turf, dirt] = [
    [
      "#82d4f1",
      "#fffcdf",
      "#97dbca",
      "#5fc8a3",
      "#36a685",
      "#9cdb64",
      "#aa663b",
    ],
    [
      "#ffaa8b",
      "#fff1ce",
      "#fec689",
      "#ec8d75",
      "#c96773",
      "#fcb756",
      "#9d4852",
    ],
    [
      "#393277",
      "#fcbae2",
      "#a58ad4",
      "#746bb7",
      "#57498e",
      "#afa6ff",
      "#563967",
    ],
  ][i];
  const grad = c.createLinearGradient(0, 0, 0, 395);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  c.fillStyle = grad;
  c.fillRect(0, 0, 800, 460);
  let seed = 41;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 55; k++)
    ellipse(c, rand() * 800, rand() * 260, 1.9, 1.9, "#fff9");
  c.save();
  c.translate(680, 82);
  for (let k = 0; k < 14; k++) {
    c.rotate(Math.PI / 7);
    c.strokeStyle = "#fff7c2";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(38, 0);
    c.lineTo(45, 0);
    c.stroke();
  }
  ellipse(c, 0, 0, 31, 31, i === 2 ? "#fff3c2" : "#ffdb57", "#fff8cf", 4);
  for (const x of [-10, 10]) {
    ellipse(c, x, 0, 2.5, 4, "#4b3443");
    ellipse(c, x * 1.65, 8, 4, 3, "#ff9980");
  }
  c.beginPath();
  c.arc(0, 3, 6, 0.35, 2.8);
  c.strokeStyle = "#4b3443";
  c.lineWidth = 2;
  c.stroke();
  c.restore();
  for (const [x, y, s] of [
    [86, 108, 1.3],
    [328, 70, 0.76],
    [554, 139, 0.9],
    [732, 193, 1],
    [192, 184, 0.66],
  ]) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.globalAlpha = i === 2 ? 0.35 : 0.92;
    for (const [a, b, d] of [
      [-40, 0, 19],
      [-18, -11, 27],
      [13, -4, 23],
      [36, 2, 16],
    ])
      ellipse(c, a, b, d, d, "#fffdf5");
    c.fillStyle = "#fffdf5";
    c.fillRect(-39, 0, 75, 17);
    c.restore();
  }
  for (let j = 0; j < 3; j++) {
    const color = [far, mid, near][j];
    for (let k = -1; k < 7 + j * 2; k++) {
      const x = (k * 142) / (1 + j * 0.27),
        y = 464,
        h = 100 + rand() * 128 - j * 35,
        w = 92 + rand() * 56;
      ellipse(c, x, y, w, h, color);
      for (let a = 0; a < 7; a++)
        ellipse(
          c,
          x + (rand() - 0.5) * w,
          470 - h + 24 + rand() * 60,
          4,
          8,
          "#ffffff2e",
        );
    }
  }
  for (let k = 0; k < 95; k++) {
    const x = rand() * 800;
    ellipse(
      c,
      x,
      388,
      12 + rand() * 19,
      10 + rand() * 26,
      rand() > 0.5 ? mid : near,
    );
  }
  let begin = 0;
  for (const [x, b] of [...level.holes, [800, 801]]) {
    plate(c, begin - 1, 390, x - begin + 1, 85, turf, dirt);
    begin = b;
  }
  for (const [x, y, w] of level.ledges) plate(c, x, y, w, 34, turf, dirt);
  for (let k = 0; k < 30; k++) {
    const x = rand() * 800;
    if (level.holes.some(([a, b]) => x > a - 5 && x < b + 5)) continue;
    const y = 379 - rand() * 12;
    c.fillStyle = "#166656";
    c.fillRect(x - 1, y, 2, 390 - y);
    for (let a = 0; a < 5; a++)
      ellipse(
        c,
        x + 4 * Math.cos(a * 1.256),
        y + 4 * Math.sin(a * 1.256),
        3,
        3,
        k % 2 ? "#fff9df" : "#ff97a6",
      );
    ellipse(c, x, y, 2.6, 2.6, "#ffce44");
  }
  return bg;
}
function plate(c, x, y, w, h, green, dirt) {
  c.beginPath();
  c.roundRect(x, y + 5, w, h - 5, 11);
  c.fillStyle = dirt;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = "#553344";
  c.stroke();
  for (let k = 0; k < w - 10; k += 19)
    for (let b = 0; b < h - 20; b += 19)
      ellipse(c, x + 10 + k, y + 22 + b, 4, 2, "#50243138");
  c.beginPath();
  c.roundRect(x - 2, y, w + 4, 15, 8);
  c.fillStyle = green;
  c.fill();
  c.strokeStyle = "#295342";
  c.lineWidth = 2.7;
  c.stroke();
  c.fillStyle = "#ffffff85";
  c.fillRect(x + 6, y + 2, w - 11, 3);
}
export function render(c, bg, state, level, extra, hero, t, ghost) {
  c.drawImage(bg, 0, 0, 800, 460);
  for (const [x, y, w] of extra) plate(c, x, y, w, 25, "#ffabd9", "#925aaf");
  if (ghost) plate(c, ...ghost, 25, "#ffffff", "#9a6fed");
  const ready = state.stars.every(Boolean);
  c.fillStyle = "#50375d";
  c.fillRect(747, 301, 5, 89);
  ellipse(c, 749, 299, 5, 5, "#fffad8", "#50375d");
  c.beginPath();
  c.moveTo(751, 305);
  c.lineTo(790, 318);
  c.lineTo(751, 333);
  c.closePath();
  c.fillStyle = ready ? "#74fc97" : "#ff6080";
  c.fill();
  c.strokeStyle = "#50375d";
  c.lineWidth = 2;
  c.stroke();
  level.stars.forEach(([x, y], i) => {
    if (!state.stars[i]) star(c, x, y + Math.sin(t / 340 + i) * 4, 21);
  });
  state.players.forEach((p, i) => {
    c.save();
    c.translate(p.x, p.y);
    const walk = Math.abs(p.dx) > 1 && p.grace > 0,
      step = Math.sin(t / 60) * 5;
    for (const s of [-1, 1])
      ellipse(
        c,
        s * 10,
        walk ? Math.min(0, step * s) - 3 : -3,
        7,
        4,
        "#282541",
      );
    c.save();
    c.scale(p.facing, 1);
    c.rotate(walk ? 0.075 * Math.sin(t / 60) : p.dy * 0.009);
    c.drawImage(
      hero,
      -32,
      -66 + (walk ? Math.abs(step) : Math.sin(t / 310) * 2),
      64,
      64,
    );
    c.restore();
    if (state.players.length > 1) {
      c.fillStyle = i ? "#174d91" : "#a03c01";
      c.font = "bold 15px Fredoka";
      c.textAlign = "center";
      c.fillText("P" + (i + 1), 0, -73);
    }
    c.restore();
  });
}
