import { renderer } from "./view.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  worker = new Worker("/worker.js", { type: "module" });
let draw = renderer(canvas),
  mode = location.pathname.startsWith("/random") ? "random" : "colony",
  paused = false,
  busy = false,
  frame,
  clock = 0,
  count = 0,
  time = 0;
$("#engine").textContent = canvas.getContext("webgl2")
  ? "WEBGL 2"
  : "CANVAS 2D";
const image = new Image();
image.src = "/lenia_save.png";
await image.decode();
const buffer = document.createElement("canvas");
buffer.width = buffer.height = 350;
const ctx = buffer.getContext("2d");
ctx.drawImage(image, 0, 0);
const source = new Uint8Array(
  ctx.getImageData(0, 0, 350, 350).data.filter((_, i) => !(i % 4)),
);
let pending = { source },
  steps = 0;
function send(advance = false) {
  if (busy || document.hidden) return;
  busy = true;
  worker.postMessage({ ...pending, scale: +$("#scale").value, advance });
  pending = {};
}
function render() {
  if (frame) draw(frame, +$("#trail").checked, $("#color").checked);
}
function resize() {
  canvas.width = canvas.height = Math.min(
    1536,
    Math.round(canvas.clientWidth * devicePixelRatio),
  );
  render();
}
new ResizeObserver(resize).observe(canvas);
canvas.onwebglcontextlost = (e) => {
  e.preventDefault();
  pause(true);
};
canvas.onwebglcontextrestored = () => {
  draw = renderer(canvas);
  render();
};
function select(m) {
  mode = m;
  pending = { source: pending.source, mode };
  steps = 0;
  for (const btn of document.querySelectorAll("[data-mode]")) {
    btn.setAttribute("aria-pressed", btn.dataset.mode === mode);
    if (btn.dataset.mode === mode) $("#name").textContent = btn.textContent;
  }
  send();
}
function pause(value) {
  paused = value;
  document.body.classList.toggle("paused", paused);
  $("#pause").textContent = paused ? "▷  Reprendre" : "Ⅱ  Pause";
  $("#status").textContent = paused ? "Pause" : "Temps réel";
  $("#fps").textContent = paused ? "PAUSE" : "— FPS";
  count = 0;
  time = performance.now();
  clock = time;
}
function tick(t) {
  const dt = 1000 / (60 * +$("#speed").value);
  if (!document.hidden && !busy) {
    if (pending.mode || pending.point) send();
    else if (steps > 0) {
      steps--;
      send(true);
    } else if (!paused && t >= clock) {
      clock = Math.max(clock + dt, t + dt * 0.2);
      send(true);
    }
  }
  requestAnimationFrame(tick);
}
worker.onmessage = ({ data }) => {
  busy = false;
  frame = data;
  render();
  $("#gen").textContent = "GÉN. " + String(data.generation).padStart(6, "0");
  $("#size").textContent = data.n + " × " + data.n;
  $("#empty").hidden = data.mass > 0;
  const t = performance.now();
  if (!paused) count++;
  if (!paused && t - time > 900) {
    $("#fps").textContent = Math.round((1000 * count) / (t - time)) + " FPS";
    count = 0;
    time = t;
  }
};
worker.onerror = () => {
  pause(true);
  $("#status").textContent = "Erreur de calcul";
};
for (const b of document.querySelectorAll("[data-mode]"))
  b.onclick = () => select(b.dataset.mode);
$("#pause").onclick = () => pause(!paused);
$("#step").onclick = () => {
  pause(true);
  steps++;
};
$("#reset").onclick = () => {
  $("#scale").value = 1;
  labels();
  select(mode);
};
$("#full").onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await $(".stage").requestFullscreen();
};
$("#full").hidden = !document.fullscreenEnabled;
canvas.onclick = (e) => {
  pending.point = {
    x: e.offsetX / canvas.clientWidth,
    y: e.offsetY / canvas.clientHeight,
    angle: (Math.floor(Math.random() * 4) * Math.PI) / 2,
  };
  send();
};
function labels() {
  $("#rate").textContent = (+$("#speed").value).toFixed(2) + " ×";
  $("#width").textContent = (+$("#scale").value).toFixed(2) + " ×";
}
$("#scale").oninput = $("#speed").oninput = labels;
$("#trail").onchange = $("#color").onchange = render;
document.addEventListener("visibilitychange", () => {
  count = 0;
  clock = time = performance.now();
});
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    pause(!paused);
  }
});
labels();
pause(false);
select(mode);
requestAnimationFrame(tick);
