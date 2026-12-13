import { download } from "./util";
// Transparent edges keep the rosette usable as a sticker or a printable keepsake.
export function saveBadge(hero, mode, difficulty) {
  const [title, fill] = {
    hop: ["Number Hop", "#ffb458"],
    times: ["Times Trail", "#ff97ae"],
    maze: ["Star Maze", "#69d7aa"],
    pairs: ["Twin Hunt", "#b5a5ff"],
  }[mode];
  const page = document.createElement("canvas");
  page.width = page.height = 960;
  const c = page.getContext("2d");
  c.translate(480, 480);
  c.strokeStyle = "#292541";
  c.lineWidth = 10;
  c.lineJoin = "round";
  function shape(path, color) {
    c.fillStyle = color;
    c.fill(path);
    c.stroke(path);
  }
  function circle(r, color) {
    const p = new Path2D();
    p.arc(0, 0, r, 0, 2 * Math.PI);
    shape(p, color);
  }
  const flower = new Path2D();
  for (let i = 0; i < 32; i++) {
    const angle = (Math.PI * i) / 16,
      r = i % 2 ? 400 : 455;
    flower.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
  flower.closePath();
  shape(flower, fill);
  circle(373, "#fff7e6");
  c.setLineDash([8, 12]);
  c.lineWidth = 4;
  circle(349, "#fffaf1");
  c.setLineDash([]);
  c.fillStyle = "#292541";
  c.textAlign = "center";
  c.font = "600 52px Fredoka, sans-serif";
  c.fillText("DrawAlive", 0, -227);
  for (let i = -1; i <= 1; i++) {
    c.save();
    c.translate(i * 110, -158 + Math.abs(i) * 18);
    c.rotate(i * 0.18);
    const star = new Path2D();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 22 : 46;
      star.lineTo(
        r * Math.sin((Math.PI * k) / 5),
        -r * Math.cos((Math.PI * k) / 5),
      );
    }
    star.closePath();
    shape(star, "#ffce45");
    c.restore();
  }
  c.drawImage(hero, -149, -112, 298, 298);
  c.lineWidth = 9;
  for (const flip of [-1, 1]) {
    c.save();
    c.scale(flip, 1);
    shape(new Path2D("M290 230 L466 230 412 300 466 370 290 370 Z"), fill);
    shape(new Path2D("M290 370 L358 320 290 278Z"), "#69568a");
    c.restore();
  }
  const banner = new Path2D();
  banner.roundRect(-359, 187, 718, 135, 22);
  shape(banner, "#302949");
  c.font = "600 75px Fredoka, sans-serif";
  c.fillStyle = "white";
  c.fillText(title, 0, 277);
  c.font = "800 30px Nunito, sans-serif";
  c.fillStyle = "#292541";
  const tag = new Path2D();
  tag.roundRect(-172, 340, 344, 65, 30);
  c.lineWidth = 6;
  shape(tag, "#ffdf72");
  c.fillStyle = "#292541";
  c.fillText("Level " + (difficulty + 1) + " champion", 0, 382);
  page.toBlob((blob) => {
    if (blob)
      download(
        blob,
        "DrawAlive-" + title.replace(" ", "-") + ".png",
        "image/png",
      );
  });
}
