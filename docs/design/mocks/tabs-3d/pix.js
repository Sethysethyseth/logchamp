/* The arena room's indexed picture. Every module here draws palette steps
 * 0..8 into a Uint8Array; colour only happens at `blit`, so a theme change is
 * a new ramp and nothing is redrawn. Pure: no DOM, imports nothing. */

/** 4 x 4 ordered dither thresholds. */
export const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

export const CROWN = ["....#....", "#...#...#", "##.###.##", "#########", "#########", ".#######."];

/* The app's LED letters (arenaEngine.js, which ui4 points here) plus `%`. */
export const FONT = {
  0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111", 4: "101101111001001",
  5: "111100111001111", 6: "111100111101111", 7: "111001001001001", 8: "111101111101111", 9: "111101111001111",
  A: "111101111101101", B: "110101110101110", C: "111100100100111", D: "110101101101110", E: "111100111100111",
  F: "111100111100100", G: "111100101101111", H: "101101111101101", I: "111010010010111", J: "001001001101111",
  K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "111101101101101", O: "111101101101111",
  P: "111101111100100", Q: "111101101111001", R: "111101110101101", S: "111100111001111", T: "111010010010010",
  U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101", Y: "101101010010010",
  Z: "111001010100111", ":": "000010000010000", "+": "000010111010000", ".": "000000000000010",
  "-": "000000111000000", "\u00b7": "000000010000000", "'": "010010000000000", "%": "101001010100101",
};

/** A w x h picture of palette steps. `mask` is only there on pictures with see-through pixels. */
export function makePix(w, h) {
  return { w, h, data: new Uint8Array(w * h), mask: null };
}

/**
 * The nine colours of one accent, as packed RGBA words ready for `blit`.
 * Written through a byte view, so the words are right on either endianness
 * and round the way ImageData does.
 */
export function rampFor([r, g, b]) {
  const words = new Uint32Array(9);
  const bytes = new Uint8ClampedArray(words.buffer);
  [5, 9, 14, 21, 31, 45, 64, 100].forEach((p, i) => {
    const t = p / 100;
    bytes.set([r * t, g * t, b * t, 255], i * 4);
  });
  const top = (c) => 255 + (c - 255) * 0.3;
  bytes.set([top(r), top(g), top(b), 255], 32);
  return words;
}

/** Colour `pix` into an ImageData of the same size. Masked-out pixels come out transparent. */
export function blit(pix, imageData, ramp) {
  const out = new Uint32Array(imageData.data.buffer, imageData.data.byteOffset, pix.w * pix.h);
  const { data, mask } = pix;
  for (let q = 0; q < out.length; q++) out[q] = mask && !mask[q] ? 0 : ramp[data[q]];
}
