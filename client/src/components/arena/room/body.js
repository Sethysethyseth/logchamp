/* The app's own muscle figure, rounded, split into heads and lit, at 2.6x.
 * Ported from the UI refresh preview. Pure: no DOM. */

import { BAY } from "./pix.js";

/* The sprite rows. The lines between muscle heads are cut in figArt, not here. A
   letter is a muscle (PARTS): C chest, S shoulders, B biceps,
   F forearms, A abs, Q quads, K calves, T traps, L lats, M middle back,
   W lower back, R triceps, G glutes, H hamstrings. `o` is the rest of the body. */
export const BODY_FRONT = [
  "........ooooo........",
  ".......ooooooo.......",
  ".......ooooooo.......",
  ".......ooooooo.......",
  "........ooooo........",
  ".........ooo.........",
  "......TTToooTTT......",
  "...SSSSCCCCCCCSSSS...",
  "..SSSSCCCCCCCCCSSSS..",
  "..SSSSCCCCCCCCCSSSS..",
  "..SSSCCCCCCCCCCCSSS..",
  "..BBB.CCCCCCCCC.BBB..",
  "..BBB..AAAAAAA..BBB..",
  "..BBB..AAAAAAA..BBB..",
  "..BBB..AAAAAAA..BBB..",
  "..BBB..AAAAAAA..BBB..",
  "..FFF..AAAAAAA..FFF..",
  "..FFF..AAAAAAA..FFF..",
  "..FFF..AAAAAAA..FFF..",
  "..FFF...ooooo...FFF..",
  "..FF...ooooooo...FF..",
  "..oo..QQQQ.QQQQ..oo..",
  "..oo..QQQQ.QQQQ..oo..",
  "......QQQQ.QQQQ......",
  "......QQQQ.QQQQ......",
  "......QQQQ.QQQQ......",
  "......QQQQ.QQQQ......",
  "......QQQQ.QQQQ......",
  "......QQQQ.QQQQ......",
  ".......QQQ.QQQ.......",
  ".......QQQ.QQQ.......",
  ".......ooo.ooo.......",
  ".......ooo.ooo.......",
  "......KKKK.KKKK......",
  "......KKKK.KKKK......",
  "......KKKK.KKKK......",
  "......KKKK.KKKK......",
  ".......KKK.KKK.......",
  ".......KKK.KKK.......",
  ".......KKK.KKK.......",
  ".......ooo.ooo.......",
  "......oooo.oooo......",
];
export const BODY_BACK = [
  "........ooooo........",
  ".......ooooooo.......",
  ".......ooooooo.......",
  ".......ooooooo.......",
  "........ooooo........",
  ".........ooo.........",
  "......TTTTTTTTT......",
  "...SSSSTTTTTTTSSSS...",
  "..SSSSLTTTTTTTLSSSS..",
  "..SSSSLLMMMMMLLSSSS..",
  "..SSSLLLMMMMMLLLSSS..",
  "..RRR.LLLMMMLLL.RRR..",
  "..RRR.LLLMMMLLL.RRR..",
  "..RRR..LLLMLLL..RRR..",
  "..RRR..LLWWWLL..RRR..",
  "..RRR...WWWWW...RRR..",
  "..FFF...WWWWW...FFF..",
  "..FFF...WWWWW...FFF..",
  "..FFF..GGGGGGG..FFF..",
  "..FFF.GGGGGGGGG.FFF..",
  "..FF..GGGGGGGGG..FF..",
  "..oo..GGGGGGGGG..oo..",
  "..oo..GGGGGGGGG..oo..",
  "......HHHH.HHHH......",
  "......HHHH.HHHH......",
  "......HHHH.HHHH......",
  "......HHHH.HHHH......",
  "......HHHH.HHHH......",
  "......HHHH.HHHH......",
  ".......HHH.HHH.......",
  ".......HHH.HHH.......",
  ".......ooo.ooo.......",
  ".......ooo.ooo.......",
  "......KKKK.KKKK......",
  "......KKKK.KKKK......",
  "......KKKK.KKKK......",
  "......KKKK.KKKK......",
  ".......KKK.KKK.......",
  ".......KKK.KKK.......",
  ".......KKK.KKK.......",
  ".......ooo.ooo.......",
  "......oooo.oooo......",
];

const PARTS = {
  C: "chest", S: "shoulders", B: "biceps", F: "forearms", Q: "quadriceps", T: "traps",
  L: "lats", M: "middle back", W: "lower back", R: "triceps", G: "glutes", H: "hamstrings",
  A: "abdominals", K: "calves",
};
/** `hit` values name muscles through this list; 0 is "no muscle". */
export const MUSCLE_KEYS = [null, ...Object.values(PARTS)];
const INDEX = Object.fromEntries(Object.keys(PARTS).map((letter, i) => [letter, i + 1]));

const SC = 2.6;
/** The size of one figure on the fine picture. */
export const BODY_W = 52;
export const BODY_H = 110;

const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);

/* Which head of its muscle a pixel belongs to: `u`, `v` are sprite coordinates, `r` the distance from the middle. */
function headOf(letter, u, v, r) {
  if (letter === "A") return r > 2.5 ? 9 : Math.min(3, Math.floor((v - 12) / 1.75));
  if (letter === "Q") return v > 26 && r < 1.7 + (v - 26) * 0.1 ? 2 : r > 3.1 ? 1 : 0;
  if (letter === "H") return r > 2.2 ? 1 : 0;
  if (letter === "K") return r > 2.3 ? 1 : 0;
  if (letter === "S") return r > 6.35 + (v - 9) * 0.12 ? 1 : 0;
  if (letter === "R") return r > 6.5 ? 1 : 0;
  if (letter === "C") return v < 8.5 + r * 0.06 ? 1 : 0;
  if (letter === "M") return v > 11 ? 1 : 0;
  if (letter === "o") return 20 + (v < 5 ? 0 : v < 7 ? 1 : v < 24 ? (r > 5 ? 2 : 3) : v < 35 ? 4 : v < 41.2 ? 5 : 6);
  return 0;
}

/* One side's letters, light and dividing lines. Built once per side. */
function figArt(rows) {
  const L = new Array(BODY_W * BODY_H);
  const id = new Array(BODY_W * BODY_H);
  const lum = new Float32Array(BODY_W * BODY_H);
  const cut = new Uint8Array(BODY_W * BODY_H);
  for (let j = 0; j < BODY_H; j++) {
    for (let i = 0; i < BODY_W; i++) {
      const u = (i + 0.5) / SC;
      const v = (j + 0.5) / SC;
      const votes = {};
      let best = ".";
      let weight = 0;
      for (let b = -2; b <= 2; b++) {
        for (let a = -2; a <= 2; a++) {
          const x = Math.floor(u) + a;
          const y = Math.floor(v) + b;
          const ch = rows[y]?.[x] ?? ".";
          const w = Math.exp(-((u - x - 0.5) ** 2 + (v - y - 0.5) ** 2) / 0.56);
          votes[ch] = (votes[ch] || 0) + w;
          if (votes[ch] > weight) {
            weight = votes[ch];
            best = ch;
          }
        }
      }
      const q = j * BODY_W + i;
      const r = Math.abs(u - 10.5);
      const side = u < 10.5 ? "l" : "r";
      L[q] = best;
      const s = headOf(best, u, v, r);
      id[q] = best === "." ? "" : best + (best === "o" && s < 22 ? "" : side) + s;
    }
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= BODY_W || j >= BODY_H ? "" : id[j * BODY_W + i]);
  const height = new Float32Array(BODY_W * BODY_H);
  const R = 4.5;
  for (let j = 0; j < BODY_H; j++) {
    for (let i = 0; i < BODY_W; i++) {
      const q = j * BODY_W + i;
      const me = id[q];
      if (!me) continue;
      let d = R;
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (at(i + a, j + b) !== me) d = Math.min(d, hyp(a, b));
      height[q] = Math.sqrt(1 - (1 - d / R) ** 2) * R;
      const near = [at(i + 1, j), at(i, j + 1)];
      cut[q] = near.some((n) => n && n !== me && n[0] !== me[0]) ? 2 : near.some((n) => n && n !== me) ? 1 : 0;
    }
  }
  for (let j = 0; j < BODY_H; j++) {
    for (let i = 0; i < BODY_W; i++) {
      const q = j * BODY_W + i;
      if (!id[q]) continue;
      let gx = 0;
      let gy = 0;
      for (let k = -1; k <= 1; k++) {
        const h = (a, b) => (at(i + a, j + b) === id[q] ? height[(j + b) * BODY_W + i + a] : height[q] * 0.4);
        gx += h(-1, k) - h(1, k);
        gy += h(k, -1) - h(k, 1);
      }
      const l = 1 / hyp(gx / 6, gy / 6, 1);
      lum[q] = -((gx / 6) * 0.5 + (gy / 6) * 0.75) * l + l * 0.55;
      if (at(i, j)[0] === "L" && (i * (i < 27 ? 1 : -1) + j * 2 + 200) % 7 < 1) lum[q] -= 0.22;
    }
  }
  return { L, lum, cut };
}

const FIGS = new Map();
const art = (side) => {
  if (!FIGS.has(side)) FIGS.set(side, figArt(side === "back" ? BODY_BACK : BODY_FRONT));
  return FIGS.get(side);
};

/**
 * Draw one figure ("front" or "back") with its top left at x, y.
 * `heat` is { muscle: 0..1 }, `selected` a muscle to outline, `hit` (optional,
 * pix.w * pix.h bytes) receives MUSCLE_KEYS indexes for tapping.
 */
export function drawBody(pix, side, x0, y0, heat, selected, hit) {
  const { L, lum, cut } = art(side);
  const set = (x, y, v) => {
    if (x < 0 || y < 0 || x >= pix.w || y >= pix.h) return;
    pix.data[y * pix.w + x] = v;
    if (pix.mask) pix.mask[y * pix.w + x] = 1;
  };
  for (let j = 0; j < BODY_H; j++) {
    for (let i = 0; i < BODY_W; i++) {
      const q = j * BODY_W + i;
      const c = L[q];
      if (c === ".") continue;
      const X = x0 + i;
      const Y = y0 + j;
      const m = PARTS[c];
      const f = m ? heat[m] || 0 : 0;
      if (m && hit && X >= 0 && Y >= 0 && X < pix.w && Y < pix.h) hit[Y * pix.w + X] = INDEX[c];
      if (m && m === selected) {
        let edge = false;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const A = i + a;
          const B = j + b;
          if (A < 0 || B < 0 || A >= BODY_W || B >= BODY_H || L[B * BODY_W + A] !== c) edge = true;
        }
        if (edge) {
          set(X, Y, 8);
          continue;
        }
      }
      let v = (m ? (f > 0 ? 3.3 + f * 3.7 : 2.5) : c === "o" ? 3 : 2.5) + (lum[q] - 0.42) * (m && f > 0 ? 3.6 : 2.6);
      if (cut[q] === 2) v = 1;
      else if (cut[q]) v -= 1.7;
      set(X, Y, Math.max(1, Math.min(8, Math.floor(v + 0.5 + (BAY[(Y & 3) * 4 + (X & 3)] - 0.5) * 0.45))));
    }
  }
}

/** The dithered ground shadow under something standing at cx, cy, with radii a, b. */
export function shadow(pix, cx, cy, a, b) {
  for (let j = -b; j <= b; j++) {
    for (let i = -a; i <= a; i++) {
      const d = (i / a) ** 2 + (j / b) ** 2;
      if (d >= 1 || d >= ((((cx + i) >> 1) + ((cy + j) >> 1)) & 1 ? 1 : 0.6)) continue;
      const x = cx + i;
      const y = cy + j;
      if (x >= 0 && y >= 0 && x < pix.w && y < pix.h) pix.data[y * pix.w + x] = 1;
    }
  }
}
