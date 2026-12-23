/* One simple move for every tab (preview): the camera pulls back a little from
 * where it is and pushes in on where it is going, as it does between Home and
 * Analytics. Every frame is drawn by the app's own code from where the camera
 * really is, so nothing is ever stretched. The first and last frame are today's.
 * - "lights": the lights go down on one place and come up on the next.
 * - "slide": the places pass sideways, as today, and the next one pushes in. */
function makeMoves({ W, H, facts }) {
  const { GS, BAY, makePix, seat, blendSeat, drawRoom, drawRoof, upscale, glide, drawHall, board, flag, underSeat, DOLLY, gearLayer, paintLayer, boardOver, FONT } = ROOMS;
  const FW = W * GS;
  const FH = H * GS;
  const ORDER = ["home", "analytics", "history", "library", "profile"];
  const inBowl = (n) => n === "home" || n === "analytics";
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const outCubic = (p) => 1 - (1 - p) ** 3;
  const inCubic = (p) => p ** 3;

  /* Home to Analytics is zoom 0.74 to 1 and the floor 7.5 rows down. The others go part of that way. */
  const BACK = { zoom: 0.86, up: 4 };
  const STEPS = 12;
  const OY = H - 20.5;
  const seats = { home: seat("home", { w: W, h: H }), analytics: seat("analytics", { w: W, h: H }) };
  const near = (n, k) => ({ ...seats[n], zoom: seats[n].zoom * mix(BACK.zoom, 1, k), oy: seats[n].oy - mix(BACK.up, 0, k) });
  const room = makePix(W, H);
  const stood = (s, t = 1) => gearLayer({ kind: facts.gear.kind, weight: facts.gear.weight, seat: s, power: 1, t, fast: t < 1 });
  const hallFacts = (n) => ({ w: W, h: H, lines: facts.lines[n], cells: n === "library" ? facts.cells : null, earned: facts.earned, ...(n === "history" ? facts.history : {}) });
  const bowlBoard = (n) => ({ w: 38, y: Math.round(seats[n].oy - (n === "home" ? 64 : 68.5)), l1: facts.lines[n][0], l2: facts.lines[n][1], days: n === "home" ? facts.days : null });

  /* Today's picture of a place. */
  function still(out, n, land = 1) {
    if (!inBowl(n)) { out.data.set(drawHall(n, hallFacts(n)).data); return; }
    const rect = drawRoom(room, seats[n], { board: bowlBoard(n) });
    drawRoof(room, seats[n]);
    upscale(out, room);
    if (n === "analytics" && land > 0) paintLayer(out, stood(seats[n], land));
    boardOver(out, room, rect);
  }

  /* A place without its board from step k of STEPS, drawn once and kept. */
  const kept = {};
  function view(n, k) {
    const key = n + k;
    if (kept[key]) return kept[key];
    const e = k / STEPS;
    const p = makePix(FW, FH);
    if (inBowl(n)) {
      const s = near(n, e);
      drawRoom(room, s);
      drawRoof(room, s);
      upscale(p, room);
      if (n === "analytics") paintLayer(p, stood(s));
    } else {
      DOLLY.zoom = mix(BACK.zoom, 1, e);
      DOLLY.up = mix(BACK.up, 0, e);
      p.data.set(drawHall(n, { ...hallFacts(n), bare: true }).data);
      DOLLY.zoom = 1;
      DOLLY.up = 0;
    }
    return (kept[key] = p);
  }
  const at = (n, e) => view(n, Math.round(clamp01(e) * STEPS));

  /* The boards, each on its own see-through picture. */
  const hung = {};
  const s13 = underSeat({ w: W, h: H, tilt: 13 });
  const differ = (draw) => {
    const a = makePix(W, H);
    const b = makePix(W, H);
    b.data.fill(9);
    draw(a);
    draw(b);
    return { ...a, data: a.data.map((v, i) => (b.data[i] === 9 ? 9 : v)) };
  };
  for (const n of ["history", "library", "profile"]) hung[n] = differ((p) => {
    board(p, s13, { l1: facts.lines[n][0], l2: facts.lines[n][1], cells: n === "library" ? facts.cells : null });
    if (n !== "profile") return;
    const P = {
      set(x, y, v) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) p.data[y * W + x] = v; },
      rect(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.set(x + i, y + j, v); },
      text(str, x, y, v) { for (const ch of str) { for (let i = 0; i < 15; i++) if (FONT[ch][i] === "1") P.set(x + (i % 3), y + ((i / 3) | 0), v); x += 4; } },
    };
    [-28, 28].forEach((d, i) => { const x = Math.round(W / 2) + d; for (const c of [x - 5, x + 5]) P.rect(c, 0, 1, Math.round(OY - 68), 3); flag(P, x, Math.round(OY - 68), facts.earned[i + 1], ["100", "1K"][i]); });
  });
  for (const n of ["home", "analytics"]) {
    // the bowl's board is drawn with its room: keep what the room did not have
    const a = makePix(W, H);
    const b = makePix(W, H);
    const rect = drawRoom(a, seats[n], { board: bowlBoard(n) });
    drawRoom(b, seats[n]);
    drawRoof(a, seats[n]);
    drawRoof(b, seats[n]);
    const [x0, y0, x1, y1] = rect;
    hung[n] = { ...a, data: a.data.map((v, i) => { const x = i % W; const y = (i / W) | 0; return v !== b.data[i] || (x >= x0 && x < x1 && y >= y1 - 17 && y < y1) || (y < y0 + 7 && (x === x0 + 4 || x === x1 - 5)) ? v : 9; }) };
  }
  function hang(out, n, x0 = 0) {
    const { data } = hung[n];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const v = data[j * W + i];
      if (v === 9 || i + x0 < 0 || i + x0 >= W) continue;
      const q = (j * FW + i + x0) * GS;
      out.data[q] = out.data[q + 1] = out.data[q + FW] = out.data[q + FW + 1] = v;
    }
  }

  /* The lights at `k` 0..1, in the grain the room is drawn with. */
  const LOW = Array.from({ length: 33 }, (_, q) => BAY.map((b) => Uint8Array.from({ length: 9 }, (_, v) => { const x = (v * q) / 32; const lo = Math.floor(x); return x - lo > b ? lo + 1 : lo; })));
  function light(out, pic, k, from) {
    const table = LOW[Math.round(clamp01(k) * 32)];
    for (let j = from * GS; j < FH; j++) for (let i = 0; i < FW; i++) out.data[j * FW + i] = table[((j >> 1) & 3) * 4 + ((i >> 1) & 3)][pic.data[j * FW + i]];
  }

  function lights(out, a, b, t, from) {
    const MID = 0.42;
    if (t < MID) { const p = t / MID; light(out, at(a, 1 - 0.5 * inCubic(p)), 1 - 0.78 * p * p, from); }
    else { const p = (t - MID) / (1 - MID); light(out, at(b, outCubic(p)), 0.22 + 0.78 * Math.min(1, outCubic(p) * 1.05), from); }
    hang(out, t < MID ? a : b);
  }

  /* Side by side with a wall between, whichever two they are. */
  const DEPTH = 0.45;
  function slide(out, a, b, t, from) {
    const dir = ORDER.indexOf(b) > ORDER.indexOf(a) ? 1 : -1;
    const e = 1 - (1 - Math.min(1, t / 0.62)) ** 4; // the page's own slide; the push in goes on a little longer
    const off = Math.round(e * W);
    for (const [n, x, k] of [[a, -dir * off, 1], [b, dir * (W - off), 1 - (1 - t) ** 2]]) {
      const pic = at(n, k);
      const shift = Math.round(x * (1 - DEPTH));
      const l = Math.max(0, x);
      const r = Math.min(W, x + W);
      for (let j = from * GS; j < FH; j++) for (let i = l * GS; i < r * GS; i++) out.data[j * FW + i] = pic.data[j * FW + i - shift * GS];
      const { data } = hung[n];
      for (let j = from; j < H; j++) for (let i = 0; i < W; i++) {
        const v = data[j * W + i];
        if (v === 9 || i + shift < l || i + shift >= r) continue;
        const q = (j * FW + i + shift) * GS;
        out.data[q] = out.data[q + 1] = out.data[q + FW] = out.data[q + FW + 1] = v;
      }
    }
    const x = dir > 0 ? W - off : off;
    if (off >= W || off <= 0) return;
    const half = Math.round(7 * Math.min(1, Math.min(x, W - x) / 14));
    for (let j = from * GS; j < FH; j++) for (let i = -half * GS; i < half * GS; i++) {
      const X = x * GS + i;
      if (X >= 0 && X < FW) out.data[j * FW + X] = i < (1 - half) * GS || i >= (half - 1) * GS ? 4 : Math.abs(i) < (half - 2) * GS ? 1 : 0;
    }
  }

  /* Home and Analytics: as the app does it now. */
  function fly(out, a, b, t, from) {
    const f = a === "home" ? t : 1 - t;
    const s = blendSeat(seats.home, seats.analytics, f);
    const one = f < 0.5 ? "home" : "analytics";
    const rect = drawRoom(room, s, { board: { ...bowlBoard(one), y: Math.round(s.oy - mix(64, 68.5, f)) }, from });
    drawRoof(room, s, from);
    upscale(out, room);
    const keep = (f - 0.35) / 0.55;
    if (a === "analytics" && keep > 0) {
      const l = stood(seats.analytics);
      const k = s.zoom;
      for (let y = 0; y < FH; y++) {
        const v = Math.floor((y - s.oy * GS) / k + seats.analytics.oy * GS) - l.y;
        if (v < 0 || v >= l.h) continue;
        for (let x = 0; x < FW; x++) {
          const u = Math.floor((x - W) / k + W) - l.x;
          if (u >= 0 && u < l.w && l.mask[v * l.w + u] && BAY[((y >> 1) & 3) * 4 + ((x >> 1) & 3)] <= keep) out.data[y * FW + x] = l.steps[v * l.w + u];
        }
      }
    }
    boardOver(out, room, rect);
  }

  /** One frame of the way from `a` to `b` at `t` 0..1 into the fine picture. */
  function frame(out, a, b, t, from = 0, kind = "lights") {
    if (inBowl(a) && inBowl(b)) fly(out, a, b, t, from);
    else if (kind === "slide") slide(out, a, b, t, from);
    else lights(out, a, b, t, from);
  }
  /** Draw one more kept step; false once there are none left. */
  function prepare() {
    for (const n of ORDER) for (let k = STEPS; k >= 0; k--) if (!kept[n + k]) { view(n, k); return true; }
    return false;
  }
  return { frame, still, glide, ORDER, prepare };
}
