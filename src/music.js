// Original 16-bar tune. Render once, then use the audio clock for gapless looping.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const beat = 60 / 104;
const melody = [
  [64, 67, 69, 0, 67, 64, 62, 0],
  [60, 0, 64, 67, 69, 0, 0, 0],
  [65, 69, 72, 0, 69, 65, 64, 0],
  [62, 0, 67, 0, 0, 0, 0, 0],
  [64, 0, 67, 69, 72, 0, 76, 0],
  [74, 72, 69, 0, 67, 0, 64, 0],
  [65, 0, 69, 72, 71, 69, 67, 0],
  [64, 0, 62, 0, 60, 0, 0, 0],
  [69, 72, 76, 0, 74, 72, 69, 0],
  [67, 0, 64, 62, 64, 0, 0, 0],
  [65, 69, 72, 0, 76, 74, 72, 0],
  [71, 0, 67, 0, 0, 0, 0, 0],
  [64, 67, 69, 0, 67, 0, 64, 0],
  [65, 0, 69, 72, 74, 72, 69, 0],
  [67, 64, 62, 0, 64, 0, 67, 0],
  [60, 0, 0, 0, 0, 0, 0, 0],
];
const chords = [
  [48, 52, 55],
  [45, 48, 52],
  [41, 45, 48],
  [43, 47, 50],
];
const harmony = [0, 1, 2, 3, 0, 1, 2, 0, 1, 0, 2, 3, 0, 2, 3, 0];
export function tune(rate = 22050) {
  const data = new Float32Array(Math.round(rate * beat * 64));
  function note(n, time, duration, loudness, bright) {
    const f = (2 * Math.PI * hz(n)) / rate,
      start = Math.round(time * beat * rate),
      length = Math.round(duration * beat * rate);
    for (let i = 0; i < length; i++) {
      const phase = f * i,
        t = i / length;
      const env = Math.min(1, i / (rate * 0.014)) * (1 - t) ** 3;
      data[(start + i) % data.length] +=
        loudness *
        env *
        (Math.sin(phase) +
          bright * Math.sin(2 * phase) +
          0.06 * Math.sin(3 * phase));
    }
  }
  melody.forEach((bar, i) => {
    const chord = chords[harmony[i]];
    const t = i * 4;
    note(chord[0], t, 3, 0.096, 0.15);
    note(chord[2], t + 2, 2, 0.063, 0.12);
    [0, 1, 2, 1].forEach((c, j) =>
      note(chord[c] + 12, t + j + 0.51, 1.26, 0.036, 0.3),
    );
    bar.forEach((n, k) => {
      if (n) note(n, t + k * 0.5 + (k % 2 ? 0.045 : 0), 1.53, 0.085, 0.21);
    });
  });
  return data;
}
export function music(wake) {
  const buttons = document.querySelectorAll("[data-music]");
  let playing = false,
    source,
    track,
    bus;
  function sync() {
    for (const button of buttons) {
      button.setAttribute("aria-pressed", playing);
      button.title = playing ? "Turn music off" : "Turn music on";
      button.querySelector("span").textContent = playing
        ? "Music on"
        : "Music off";
    }
  }
  function stop() {
    if (!source) return;
    const now = bus.context.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setTargetAtTime(0, now, 0.015);
    source.stop(now + 0.08);
    source = null;
  }
  function start() {
    if (document.hidden || source || !playing) return;
    const ctx = wake();
    if (!ctx) {
      playing = false;
      sync();
      return;
    }
    if (!track) {
      const samples = tune();
      track = ctx.createBuffer(1, samples.length, 22050);
      track.copyToChannel(samples, 0);
    }
    const player = ctx.createBufferSource(),
      volume = ctx.createGain();
    volume.gain.value = 0;
    volume.gain.setTargetAtTime(0.48, ctx.currentTime, 0.09);
    player.buffer = track;
    player.loop = true;
    player.connect(volume).connect(ctx.destination);
    player.onended = () => {
      player.disconnect();
      volume.disconnect();
    };
    player.start();
    source = player;
    bus = volume;
  }
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        playing = !playing;
        if (playing) start();
        else stop();
        sync();
      }),
  );
  document.addEventListener("visibilitychange", () =>
    document.hidden ? stop() : start(),
  );
  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", start);
  sync();
}
