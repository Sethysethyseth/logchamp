import dunk from "../../assets/dunk-pixels.png";

/* "LeBron is gone", the ending (Seth, Dec 31): the note breaks into pixels, they
 * swarm into the dunk, it holds, then it crumbles. The picture is stored one
 * image pixel per square, so its size sets how blocky it looks. One throwaway
 * canvas on <body>, never in the way of a tap; it removes itself. */

const SWARM_MS = 1150; // the longest any one square is in the air
const STAGGER_MS = 260;
const HOLD_MS = 1500;
const FALL_MS = 620;
const SWEEP_MS = 520;
const SIDE_PX = 14;
const MAX_WIDTH_PX = 460;

let cached = null;

/** Loads the picture ahead of time, so it is ready when the note breaks. */
export function preloadDunk() {
  if (cached) return;
  cached = { img: new Image(), squares: null };
  cached.img.src = dunk;
}

/* Every square of the picture, sorted by colour so the canvas changes ink as rarely as it can. */
function squaresOf(img) {
  const small = document.createElement("canvas");
  const w = (small.width = img.naturalWidth);
  const h = (small.height = img.naturalHeight);
  const g = small.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const { data } = g.getImageData(0, 0, w, h);
  const out = [];
  for (let i = 0; i < w * h; i += 1) {
    out.push({ col: i % w, row: Math.floor(i / w), color: `rgb(${data[i * 4]},${data[i * 4 + 1]},${data[i * 4 + 2]})` });
  }
  return out.sort((a, b) => (a.color < b.color ? -1 : a.color > b.color ? 1 : 0));
}

const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * @param {HTMLElement} el the note, wherever the finger left it
 * @param {{ ux?: number, uy?: number }} [o] the unit direction it was thrown
 * @returns {boolean} false when the picture is not ready: break up some other way
 */
export function playDunk(el, { ux = 0, uy = 1 } = {}) {
  const from = el.getBoundingClientRect();
  if (!cached?.img.complete || !cached.img.naturalWidth || !from.width) return false;
  cached.squares ??= squaresOf(cached.img);
  const { img, squares } = cached;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:1400;pointer-events:none";
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  /* Real screen pixels from here on: whole squares, no seams. */
  const cols = img.naturalWidth;
  const rows = img.naturalHeight;
  const cell = Math.max(1, Math.floor((Math.min(vw - SIDE_PX * 2, MAX_WIDTH_PX) * dpr) / cols));
  const left = Math.round((canvas.width - cols * cell) / 2);
  const top = Math.round(canvas.height * 0.4 - (rows * cell) / 2);

  /* It leaves the note in the note's own colours. */
  const note = getComputedStyle(el);
  const body = note.backgroundColor;
  const ink = getComputedStyle(el.querySelector("p") || el).color;
  const button = getComputedStyle(el.querySelector("button") || el).color;

  const throwBy = 130 * dpr;
  const parts = squares.map((s) => {
    const x0 = (from.left + Math.random() * from.width) * dpr;
    const y0 = (from.top + Math.random() * from.height) * dpr;
    const x1 = left + s.col * cell;
    const y1 = top + s.row * cell;
    const roll = Math.random();
    return {
      color: s.color,
      first: roll < 0.14 ? ink : roll < 0.2 ? button : body,
      x0,
      y0,
      x1,
      y1,
      /* Out the way it was thrown first, then round to its place. */
      cx: x0 + ux * throwBy + (Math.random() - 0.5) * 260 * dpr,
      cy: y0 + uy * throwBy + (Math.random() - 0.5) * 220 * dpr,
      wait: Math.random() * STAGGER_MS,
      air: SWARM_MS * (0.68 + Math.random() * 0.32),
      turn: 0.3 + Math.random() * 0.35, // when it takes the picture's colour
      /* The crumble: left to right, a little ragged. */
      fall: (s.col / cols) * SWEEP_MS * 0.7 + Math.random() * SWEEP_MS * 0.3,
      vx: (0.02 + Math.random() * 0.14) * dpr,
      vy: (-0.1 + Math.random() * 0.12) * dpr,
    };
  });

  const settled = STAGGER_MS + SWARM_MS;
  const crumbles = settled + HOLD_MS;
  const over = crumbles + SWEEP_MS + FALL_MS;
  let start = 0;

  function step(now) {
    start ||= now;
    const t = now - start;
    if (t >= over) {
      canvas.remove();
      return;
    }
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (t >= settled && t < crumbles) {
      ctx.drawImage(img, left, top, cols * cell, rows * cell);
    } else if (t < settled) {
      let inkNow = "";
      for (const p of parts) {
        const k = Math.min(1, Math.max(0, (t - p.wait) / p.air));
        const e = easeInOut(k);
        const q = 1 - e;
        const x = q * q * p.x0 + 2 * q * e * p.cx + e * e * p.x1;
        const y = q * q * p.y0 + 2 * q * e * p.cy + e * e * p.y1;
        const c = k < p.turn ? p.first : p.color;
        if (c !== inkNow) ctx.fillStyle = inkNow = c;
        ctx.fillRect(Math.round(x), Math.round(y), cell, cell);
      }
    } else {
      let inkNow = "";
      for (const p of parts) {
        const age = Math.max(0, t - crumbles - p.fall);
        if (age >= FALL_MS) continue;
        const k = age / FALL_MS;
        const size = Math.max(1, Math.round(cell * (1 - 0.7 * k)));
        ctx.globalAlpha = 1 - k * k;
        if (p.color !== inkNow) ctx.fillStyle = inkNow = p.color;
        ctx.fillRect(Math.round(p.x1 + p.vx * age), Math.round(p.y1 + p.vy * age + 0.0006 * dpr * age * age), size, size);
      }
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  return true;
}
