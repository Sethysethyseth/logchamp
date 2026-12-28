import { writeFileSync, mkdirSync } from "fs";
import { deflateSync, crc32 } from "zlib";
import { MODELS, CAMS } from "./models.mjs";
import { GEAR, ICON_CAMS, shade, paintLayer } from "./gear.gen.mjs";
import { makePix, rampFor, blit } from "/home/user/logchamp/client/src/components/arena/room/pix.js";
const ramp = rampFor([0x8b, 0x9b, 0xff]);
export function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", hd), ch("IDAT", deflateSync(raw, { level: 9 })), ch("IEND", Buffer.alloc(0))]);
}
export function draw(shapes, cam, W = 180, H = 138) {
  const p = makePix(W, H); p.mask = new Uint8Array(W * H);
  paintLayer(p, shade(shapes, cam, { W, H }));
  const img = { data: new Uint8ClampedArray(W * H * 4) };
  blit(p, img, ramp);
  return img.data;
}
const WT = { kettlebell: 53, mat: 0, trapbar: 325, landmine: 90, ezbar: 75, preacher: 65, backext: 0, ghd: 0, situp: 0, flatbench: 0, farmers: 90, sled: 180, dips: 45, hipthrust: 225, thrustmachine: 180, beltsquat: 180, safetybar: 225, swissbar: 135, seatedcalf: 90, shrug: 180, pendulum: 180, reversehyper: 90 };
const LOAD = 135;
mkdirSync(new URL("./img", import.meta.url), { recursive: true });
const only = process.argv.slice(2);
if (process.argv[1].endsWith("render.mjs")) {
  const keys = only.length ? only : Object.keys(MODELS);
  for (const k of keys) {
    writeFileSync(new URL(`./img/${k}.png`, import.meta.url), png(180, 138, draw(MODELS[k](WT[k] ?? LOAD, "lb", 1, 0), CAMS[k])));
    writeFileSync(new URL(`./img/${k}-s.png`, import.meta.url), png(90, 69, draw(MODELS[k](WT[k] ?? LOAD, "lb", 1, 0), CAMS[k], 90, 69)));
  }
  if (!only.length) for (const k in GEAR) writeFileSync(new URL(`./img/now-${k}.png`, import.meta.url), png(180, 138, draw(GEAR[k](k === "db" ? 50 : k === "belt" || k === "peg" ? 45 : LOAD, "lb", 1, 0), ICON_CAMS[k])));
  // contact sheet
  const all = only.length ? keys : keys.concat(Object.keys(GEAR).map((k) => "now-" + k));
  const C = 5, S = 2, cw = 180 * S, chh = 138 * S; const { readFileSync } = await import("fs");
  writeFileSync(new URL("./sheet.html", import.meta.url), `<body style="margin:0;background:#0b0d1a;color:#ccd;font:16px sans-serif;display:grid;grid-template-columns:repeat(${C},${cw}px);gap:4px">` + all.map((k) => `<div>${k}<br><img style="image-rendering:pixelated;width:${cw}px" src="data:image/png;base64,${readFileSync(new URL(`./img/${k}.png`, import.meta.url)).toString("base64")}"></div>`).join(""));
}
