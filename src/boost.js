import { $, modal } from "./util";
import { tidy, colourIn, rgb } from "./ink";

const paints = [
  "#ffad4f",
  "#61d9c2",
  "#ffe375",
  "#ee8cd2",
  "#a7a1ff",
  "#8bdcf9",
].map(rgb);
function layer() {
  const c = document.createElement("canvas");
  c.width = 600;
  c.height = 500;
  return c.getContext("2d", { willReadFrequently: true });
}
// Paint and sticker styling are separate from learned ink cleanup.
function sticker(base) {
  const gloss = layer();
  gloss.drawImage(base, 0, 0);
  gloss.globalCompositeOperation = "source-atop";
  const light = gloss.createLinearGradient(0, 0, 130, 500);
  light.addColorStop(0, "#fffadc73");
  light.addColorStop(0.45, "#fff6e502");
  light.addColorStop(1, "#5120bf45");
  gloss.fillStyle = light;
  gloss.fillRect(0, 0, 600, 500);
  const rim = layer();
  rim.drawImage(base, 0, 0);
  rim.globalCompositeOperation = "source-in";
  rim.fillStyle = "#fffdf6";
  rim.fillRect(0, 0, 600, 500);
  const backing = layer();
  for (let a = 0; a < 32; a++) {
    const rad = (a * Math.PI) / 16;
    backing.drawImage(rim.canvas, Math.cos(rad) * 9, Math.sin(rad) * 9);
  }
  const final = layer();
  final.shadowColor = "#352757ad";
  final.shadowOffsetY = 4;
  final.shadowBlur = 3;
  final.drawImage(backing.canvas, 0, 0);
  final.shadowColor = "transparent";
  final.drawImage(gloss.canvas, 0, 0);
  return final.canvas;
}
export function enhance(pad, apply) {
  modal(`<h2>AI enhance</h2>
 <p>A tiny AI model tidies rough edges on this device. Add colour to closed shapes or give your hero a sticker border.</p>
 <div class="comparison">
 <figure><canvas width="600" height="500" id="before"></canvas><figcaption>Original</figcaption></figure>
 <figure><canvas width="600" height="500" id="after"></canvas><figcaption>Preview</figcaption></figure></div>
 <div id="styles"><button>Clean lines</button><button>Colour in</button><button>Sticker</button></div>
 <p id="styleNote" role="status"></p>
 <p>Using the preview joins all pieces into one. Undo brings them back.</p><div class="row between"><button id="cancelBoost">Keep original</button><button class="primary" id="useBoost">Use preview</button></div>`);
  $("before").getContext("2d").drawImage(pad.canvas, 0, 0);
  const image = pad.getImageData(0, 0, 600, 500);
  tidy(image);
  const clean = layer(),
    colour = layer();
  clean.putImageData(image, 0, 0);
  const regions = colourIn(image, paints);
  colour.putImageData(image, 0, 0);
  const styles = [clean.canvas, colour.canvas, sticker(colour.canvas)];
  const choices = Array.from($("styles").children);
  const preview = $("after").getContext("2d");
  function pick(i) {
    choices.forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    preview.clearRect(0, 0, 600, 500);
    preview.drawImage(styles[i], 0, 0);
    $("styleNote").textContent =
      i === 0
        ? "Smooth the outlines and keep your colours."
        : i === 2
          ? "Add a creamy white border, soft shading and a little shadow."
          : regions
            ? "Fill empty shapes and keep colours you’ve already painted."
            : "No empty shapes found. Try drawing a closed outline first.";
  }
  choices.forEach((b, i) => (b.onclick = () => pick(i)));
  pick(2);
  $("cancelBoost").onclick = () => $("dialog").close();
  $("useBoost").onclick = () => {
    apply(preview.canvas);
    $("dialog").close();
  };
}
