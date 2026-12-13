const $ = (s) => document.querySelector(s);
const icon = (name) =>
  '<svg class="icon" aria-hidden="true"><use href="#glyph-' +
  name +
  '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => (e.outerHTML = icon(e.dataset.icon)));
const read = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem("reelwalk." + key)) ?? def;
  } catch {
    return def;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem("reelwalk." + key, JSON.stringify(value));
  } catch {
    notify("Storage unavailable. Changes last for this visit.");
  }
};
const modal = $("#modal"),
  game = $("#game"),
  world = $("#world"),
  player = $("#player");
let look = read("character", { outfit: 0, skin: 0, hair: 0 });
let toastTimer;
function notify(msg) {
  const t = $("#toast");
  t.hidden = false;
  t.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2600);
}
const theatres = [
  {
    name: "All Genres",
    genre: "",
    x: 793,
    y: 385,
    lx: 793,
    ly: 262,
    color: "#ffdf84",
    box: [477, 40, 635, 310],
  },
  {
    name: "Sci-Fi",
    genre: "ScienceFiction",
    x: 341,
    y: 516,
    lx: 286,
    ly: 363,
    color: "#64ecff",
    box: [0, 121, 440, 364],
  },
  {
    name: "Horror",
    genre: "Horror",
    x: 1245,
    y: 516,
    lx: 1290,
    ly: 363,
    color: "#d7a1ff",
    box: [1147, 120, 439, 368],
  },
  {
    name: "Romance",
    genre: "Romance",
    x: 409,
    y: 930,
    lx: 240,
    ly: 780,
    color: "#ff96cd",
    box: [0, 575, 384, 417],
  },
  {
    name: "Comedy",
    genre: "Comedy",
    x: 1177,
    y: 930,
    lx: 1350,
    ly: 780,
    color: "#ffcd5b",
    box: [1200, 575, 386, 417],
  },
];
const X = (x) => (x / 1586) * 100 + "%",
  Y = (y) => (y / 992) * 100 + "%";
const pos = { x: 793, y: 600 },
  keys = new Set(),
  clamp = (n, a, b) => Math.max(a, Math.min(n, b));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let scale = 1,
  camX = 0,
  camY = 0,
  drag = null,
  manual = false,
  route = [],
  destination = null,
  near = null,
  dir = "down",
  lastPose = "",
  lastTime = 0,
  step = 0,
  moving = false;
function drawActor(frame = 0) {
  const pose = dir + frame + JSON.stringify(look);
  if (pose !== lastPose) {
    $(".actor").innerHTML = sprite(look, dir, frame);
    lastPose = pose;
  }
  player.style.left = X(pos.x);
  player.style.top = Y(pos.y);
}
function portrait() {
  $("#profile").innerHTML = sprite(look);
  drawActor();
}
function size() {
  const w = game.clientWidth,
    h = game.clientHeight;
  scale = Math.min(Math.max(h / 992, w / 1586), h / 880);
  world.style.width = 1586 * scale + "px";
  world.style.height = 992 * scale + "px";
  world.style.setProperty("--unit", scale);
  manual = false;
  camera(true);
}
let lastCamera;
function camera(snap = false) {
  const w = game.clientWidth,
    h = game.clientHeight,
    W = 1586 * scale,
    H = 992 * scale;
  if (!manual) {
    const tx =
      W <= w
        ? (w - W) * 0.5
        : clamp(
            w * 0.5 -
              pos.x * scale +
              clamp((793 - pos.x) * 0.34, -115, 115) * scale,
            w - W,
            0,
          );
    const ty = clamp(
      -(H - h) * clamp(0.17 + (pos.y - 600) / 350, 0.06, 1),
      h - H,
      0,
    );
    camX += (tx - camX) * (snap || reduce ? 1 : 0.15);
    camY += (ty - camY) * (snap || reduce ? 1 : 0.15);
  }
  const state = [Math.round(camX), Math.round(camY), w, h].join(",");
  if (state === lastCamera) return;
  lastCamera = state;
  theatres.forEach((t) => {
    const x = t.lx * scale + camX,
      cutoff = t.genre ? 60 : 75;
    const side = x < cutoff ? "left" : x > w - cutoff ? "right" : "";
    if (side === t.side) return;
    t.side = side;
    t.edge.hidden = !side;
    t.edge.className = "edge " + side;
    t.button.querySelector(".sign").hidden = !!side;
  });
  world.style.transform =
    "translate3d(" + Math.round(camX) + "px," + Math.round(camY) + "px,0)";
}
function plant() {
  theatres.forEach((t) => {
    const [x, y, w, h] = t.box;
    const b = document.createElement("button");
    b.className = "door";
    b.ariaLabel = "Enter " + t.name;
    b.style.cssText =
      "left:" +
      X(x) +
      ";top:" +
      Y(y) +
      ";width:" +
      X(w) +
      ";height:" +
      Y(h) +
      ";--color:" +
      t.color;
    b.innerHTML =
      '<span class="sign" style="left:' +
      ((t.lx - x) / w) * 100 +
      "%;top:" +
      ((t.ly - y) / h) * 100 +
      '%"><span>' +
      t.name +
      "</span><small>Enter</small></span>";
    b.onclick = (event) => {
      if (!moved || !event.detail) travel(t);
    };
    $("#doors").append(b);
    t.button = b;
    const edge = document.createElement("button");
    edge.textContent = t.name;
    edge.hidden = true;
    edge.tabIndex = -1;
    edge.setAttribute("aria-label", "Walk to " + t.name);
    edge.style.cssText =
      "--color:" +
      t.color +
      ";top:" +
      (t.ly > 600 ? 74 : t.genre ? 47 : 24) +
      "%";
    edge.onclick = (e) => {
      if (!moved || !e.detail) travel(t);
    };
    t.edge = edge;
    game.append(edge);
  });
  for (let i = 0; i < 46; i++) {
    const d = document.createElement("span");
    d.style.cssText =
      "left:" +
      Math.random() * 100 +
      "%;top:" +
      (12 + Math.random() * 88) +
      "%;animation-duration:" +
      (3 + Math.random() * 5) +
      "s;animation-delay:-" +
      Math.random() * 9 +
      "s";
    $("#fireflies").append(d);
  }
  portrait();
  size();
  requestAnimationFrame(tick);
}
// A horizontal cross-section of the pavement, sampled at each bend.
const edge = [
  [375, 725],
  [412, 715],
  [429, 562],
  [465, 487],
  [513, 312],
  [557, 204],
  [580, 233],
  [639, 402],
  [704, 423],
  [749, 491],
  [810, 573],
  [878, 580],
  [904, 473],
  [934, 357],
  [968, 315],
];
function bound(x, y) {
  y = clamp(y, 375, 968);
  let k = 1;
  while (edge[k][0] < y) k++;
  const [a, b] = edge[k - 1],
    [c, d] = edge[k];
  const min = b + ((d - b) * (y - a)) / (c - a);
  return { x: clamp(x, min, 1586 - min), y };
}
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function cancelWalk() {
  route = [];
  destination = null;
  $("#target").hidden = true;
}
function walk(x, y, t = null) {
  manual = false;
  cancelWalk();
  destination = t;
  const p = bound(x, y);
  // Route around the footlights, trees and flower beds at the lower corners.
  if (pos.y > 897 && p.y < 878) route.push(bound(pos.x, 860));
  if (pos.y < 878 && p.y > 897) route.push(bound(p.x, 860));
  route.push(p);
  const target = $("#target");
  target.hidden = false;
  target.style.left = X(p.x);
  target.style.top = Y(p.y);
}
function travel(t) {
  if (modal.open) modal.close();
  keys.clear();
  walk(t.x, t.y, t);
  chime(392);
}
function getNear() {
  return theatres.find((t) => distance(pos, t) < (t.y > 800 ? 158 : 120));
}
function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  let dx = 0,
    dy = 0;
  const speed = dt * (destination ? 525 : 335);
  if (!modal.open) {
    const down = (a, b) => +(keys.has(a) || keys.has(b));
    dx = down("d", "arrowright") - down("a", "arrowleft");
    dy = down("s", "arrowdown") - down("w", "arrowup");
    if (dx || dy) {
      const n = Math.hypot(dx, dy);
      dx *= speed / n;
      dy *= speed / n;
    } else if (route.length) {
      const p = route[0],
        dist = distance(p, pos),
        f = dist === 0 ? 1 : Math.min(1, speed / dist);
      dx = (p.x - pos.x) * f;
      dy = (p.y - pos.y) * f;
      if (f === 1) route.shift();
    }
  }
  if (dx || dy) {
    dir =
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "down"
          : "up";
    Object.assign(pos, bound(pos.x + dx, pos.y + dy));
    step += dt * 9;
    drawActor([1, 0, 2, 0][Math.floor(step) % 4]);
    if (!moving) {
      player.classList.add("moving");
      moving = true;
    }
  } else if (moving) {
    drawActor();
    player.classList.remove("moving");
    moving = false;
  }
  const next = getNear();
  if (next !== near) {
    near?.button.classList.remove("near");
    near = next;
    near?.button.classList.add("near");
  }
  if (!route.length && !modal.open) {
    if (destination || !$("#target").hidden) {
      const t = destination;
      cancelWalk();
      if (t) enter(t);
    }
  }
  camera();
  requestAnimationFrame(tick);
}
let moved = false;
game.addEventListener("pointerdown", (e) => {
  moved = false;
  drag = { x: e.clientX, y: e.clientY, cx: camX, cy: camY, id: e.pointerId };
});
game.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!moved && Math.hypot(dx, dy) > 8) {
    moved = true;
    game.setPointerCapture(e.pointerId);
    cancelWalk();
  }
  if (moved) {
    manual = true;
    if (1586 * scale > game.clientWidth)
      camX = clamp(drag.cx + dx, game.clientWidth - 1586 * scale, 0);
    camY = clamp(drag.cy + dy, game.clientHeight - 992 * scale, 0);
  }
});
game.addEventListener("pointercancel", () => (drag = null));
game.addEventListener("pointerup", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  drag = null;
  if (!moved && !e.target.closest("button")) {
    const x = (e.clientX - camX) / scale,
      y = (e.clientY - camY) / scale;
    if (distance({ x, y }, { x: pos.x, y: pos.y - 40 }) < 45) {
      customize();
      return;
    }
    walk(x, y);
  }
});
window.addEventListener("blur", () => {
  keys.clear();
  drag = null;
});
window.addEventListener("resize", size);
window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (modal.open) return;
  if (
    [
      "w",
      "a",
      "s",
      "d",
      "arrowup",
      "arrowdown",
      "arrowright",
      "arrowleft",
    ].includes(k)
  ) {
    e.preventDefault();
    cancelWalk();
    manual = false;
    keys.add(k);
    return;
  }
  if (e.repeat) return;
  if (k === "e") {
    if (near) enter(near);
    else notify("Walk closer to a theatre or click its sign.");
  }
  if (k === "m") showMap();
  if (k === "?") help();
  if (k === "/") {
    e.preventDefault();
    browse("", true);
  }
  if (k === "escape") {
    manual = false;
    cancelWalk();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
let audioCtx,
  sound = false,
  musicTimer;
function chime(hz = 440, delay = 0, duration = 0.18, gain = 0.048) {
  if (!sound) return;
  const osc = audioCtx.createOscillator(),
    amp = audioCtx.createGain(),
    when = audioCtx.currentTime + delay;
  osc.type = "sine";
  osc.frequency.value = hz;
  osc.connect(amp);
  amp.connect(audioCtx.destination);
  amp.gain.setValueAtTime(0.00001, when);
  amp.gain.exponentialRampToValueAtTime(gain, when + 0.03);
  amp.gain.exponentialRampToValueAtTime(0.00001, when + duration);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}
$("#audio").onclick = async () => {
  try {
    audioCtx ??= new AudioContext();
    if (sound) {
      sound = false;
      clearInterval(musicTimer);
      await audioCtx.suspend();
    } else {
      await audioCtx.resume();
      sound = true;
      let i = 0;
      const notes = [
        293.66, 440, 554.37, 659.25, 246.94, 369.99, 440, 554.37, 196, 293.66,
        369.99, 440, 220, 329.63, 440, 493.88,
      ];
      const play = () => {
        if (!document.hidden) {
          chime(notes[i], 0, 2.6, 0.035);
          if (i % 4 === 0) chime(notes[i] / 2, 0, 3.3, 0.04);
          i = (i + 1) % notes.length;
        }
      };
      play();
      musicTimer = setInterval(play, 660);
    }
    const b = $("#audio");
    b.innerHTML = icon(sound ? "volume-2" : "volume-x");
    b.title = b.ariaLabel = sound ? "Turn sound off" : "Turn sound on";
  } catch {
    notify("Sound is unavailable on this device.");
  }
};
