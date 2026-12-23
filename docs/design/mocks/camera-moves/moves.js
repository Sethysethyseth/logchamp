/* Camera moves between the five places (preview). Every place stays the picture
 * it is today; on the way, that picture is laid over the place's real shape
 * (floor, walls, stands) and looked at from wherever the camera is, so the first
 * and last frame are exactly today's.
 * - Home, Analytics and History are one bowl: the camera circles the platform.
 * - Library and Profile are under its stands: in through the gate, down through
 *   the floor from History, sideways past the wall between the two.
 * The scoreboard hangs square to you the whole way and turns over. */
function makeMoves({ W, H, facts }) {
  const { GS, HD, BAY, CROWN, makePix, seat, drawRoom, drawRoof, project, upscale, glide, drawHall, weightRoom, lockerRoom, board, flag, underSeat, gearLayer, paintLayer, boardOver } = ROOMS;
  const FW = W * GS;
  const FH = H * GS;
  const rad = (d) => (d * Math.PI) / 180;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const ramp = (a, b, t) => { const q = clamp01((t - a) / (b - a)); return q * q * (3 - 2 * q); };
  const BOWL = ["home", "analytics"];
  const OY = H - 20.5;

  /* ---------- today's pictures ---------- */
  const M = 12; // the two rooms are drawn a little wider, so a moving camera has something to see
  const lib = weightRoom({ w: W + 2 * M, h: H, power: 1, reach: 86 }); // its racks run on toward you
  const loc = lockerRoom({ w: W + 2 * M, h: H, power: 1 });
  if (facts.earned[0]) for (const p of [loc.fine, loc.plain]) CROWN.forEach((r, b) => [...r].forEach((c, i) => c === "#" && (p.data[(loc.shelf[1] - CROWN.length + b) * p.w + loc.shelf[0] - 4 + i] = 8)));
  const his = drawHall("history", { w: W, h: H, lines: facts.lines.history, ...facts.history, bare: true });
  const seats = { home: seat("home", { w: W, h: H }), analytics: seat("analytics", { w: W, h: H }) };

  /* The boards, each on its own see-through picture. */
  const blank = () => { const p = makePix(W, H); p.data.fill(9); return p; };
  const hung = {};
  const s13 = underSeat({ w: W, h: H, tilt: 13 });
  for (const n of ["history", "library", "profile"]) board((hung[n] = blank()), s13, { l1: facts.lines[n][0], l2: facts.lines[n][1], cells: n === "library" ? facts.cells : null });
  for (const [n, up] of [["home", 64], ["analytics", 68.5]]) drawRoom((hung[n] = blank()), seats[n], { only: true, board: { w: 38, y: Math.round(seats[n].oy - up), l1: facts.lines[n][0], l2: facts.lines[n][1], days: n === "home" ? facts.days : null } });
  const flags = blank();
  {
    const P = { rect(x, y, w, h, v) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, v); }, set(x, y, v) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < W && y < H) flags.data[y * W + x] = v; }, text(str, x, y, v) { for (const ch of str) { const q = ROOMS.FONT[ch]; for (let i = 0; i < 15; i++) if (q[i] === "1") this.set(x + (i % 3), y + ((i / 3) | 0), v); x += 4; } } };
    [W / 2 - 28, W / 2 + 28].forEach((x, i) => { x = Math.round(x); for (const c of [x - 5, x + 5]) P.rect(c, 0, 1, Math.round(OY - 68), 3); flag(P, x, Math.round(OY - 68), facts.earned[i + 1], ["100", "1K"][i]); });
  }
  /* `spin` 1..0..1: how much of the board faces you as it turns over. */
  function hang(out, pic, dy = 0, spin = 1) {
    dy = Math.round(dy);
    if (spin < 0.06) spin = 0.06;
    for (let j = 0; j < H; j++) {
      const sj = j - dy;
      if (sj < 0 || sj >= H) continue;
      for (let i = 0; i < W; i++) {
        const si = Math.floor(W / 2 + (i + 0.5 - W / 2) / spin);
        const v = si >= 0 && si < W ? pic.data[sj * W + si] : 9;
        if (v === 9) continue;
        for (let b = 0; b < GS; b++) for (let a = 0; a < GS; a++) out.data[(j * GS + b) * FW + i * GS + a] = v;
      }
    }
  }

  /* ---------- the camera ---------- */
  /* Eye, turn, tilt and focal length; `oy` is the row its middle sits on, as a seat has it. */
  const under = (tilt, x = 0) => ({ x, y: HD * Math.sin(rad(tilt)), z: HD * Math.cos(rad(tilt)), yaw: 0, tilt, f: HD, oy: OY });
  const LIB = under(13);
  const LOCK_X = 118; // the locker room, next door
  const LOCK = under(14, LOCK_X);
  const between = (a, b, t) => { const o = {}; for (const k in a) o[k] = mix(a[k], b[k], t); return o; };

  const mirror = (v, n) => { v %= 2 * n; if (v < 0) v += 2 * n; return v < n ? v : 2 * n - 1 - v; };
  /* What a picture shows of a point, seen from the picture's own seat. */
  function taker(pic, rest, margin) {
    const cp = Math.cos(rad(rest.tilt));
    const sp = Math.sin(rad(rest.tilt));
    const mid = (W / 2 + margin) * GS;
    return (x, y, z, data = pic.data) => {
      const k = (HD * GS) / Math.max(12, HD - (z * cp + y * sp));
      const px = mirror(Math.floor(mid + (x - rest.x) * k), pic.w);
      const py = Math.max(0, Math.min(pic.h - 1, Math.floor(rest.oy * GS - (y * cp - z * sp) * k)));
      return data[py * pic.w + px];
    };
  }
  /* What stands on the floor is lifted off its picture and stood up again; its shadow stays down. */
  const propOf = (r) => {
    const up = new Uint8Array(r.fine.data.length).fill(9);
    const floor = r.plain.data.slice();
    r.fine.data.forEach((v, i) => { if (v < floor[i]) floor[i] = v; else if (v > floor[i]) up[i] = v; });
    r.floor = floor;
    return up;
  };
  const libProp = propOf(lib);
  const locProp = propOf(loc);
  const fromLib = taker({ ...lib.fine, data: lib.floor }, LIB, M);
  const fromLoc = taker({ ...loc.fine, data: loc.floor }, LOCK, M);
  const fromHis = taker(his, LIB, 0);

  const WALL = [57, 65]; // between the two rooms
  const GATE = { half: 25, h: 42, z: -165 };
  const HIS_UP = 156; // History's floor over Library's
  const SLAB = [140, 152];
  const CUT = 60; // where the building is cut open for you

  /* The stands: floor, barrier, rows, and the wall behind them. Straight from the ray. */
  function hisHit(ex, ey, ez, dx, dy, dz, openFloor = false) {
    if (dz >= -1e-4) return 9;
    let t = (54 - ez) / dz;
    let y = ey + dy * t;
    let sky = false;
    if (y < 0) { t = dy < 0 ? -ey / dy : t; if (ez + dz * t > 72 && openFloor) return 9; return fromHis(ex + dx * t, Math.max(0, ey + dy * t), ez + dz * t); }
    if (y > 8) {
      // up the rows: y = 8 + (54 - z) * SLOPE
      const t2 = (8 + (54 - ez) * SLOPE - ey) / (dy + dz * SLOPE);
      const z = ez + dz * t2;
      sky = !(t2 > 0 && z <= 54 && z >= 8);
      t = sky ? (4 - ez) / dz : t2;
    }
    y = ey + dy * t;
    const x = ex + dx * t;
    if (sky && Math.abs(x) > 49) return fromHis(Math.sign(x) * (49 - Math.abs(mirror(Math.floor(Math.abs(x) - 49), 8))), y, ez + dz * t); // past its edges, more city and night, never a second moon
    return fromHis(x, y, ez + dz * t);
  }
  const SLOPE = 39 / 46;
  /* Racks and lockers go on toward you past what their picture shows: the last one again. */
  const again = (z, step, last = 4) => (z < last ? z : last - step + ((z - last) % step));

  const api = { coarse: false }; // a slow phone draws the moving frames in room pixels
  let bowlPix = null; // what the gate looks out on
  const roomPix = makePix(W, H);
  const rays = (c) => {
    const p = rad(c.tilt);
    const w = rad(c.yaw);
    return { sp: Math.sin(p), cp: Math.cos(p), sw: Math.sin(w), cw: Math.cos(w) };
  };

  /* Under the stands, and the stands themselves above the floor slab. `up`: History is overhead. */
  function drawUnder(out, c, { up = false, gateLift = 0, from = 0 } = {}) {
    const { sp, cp, sw, cw } = rays(c);
    const { data } = out;
    const cut = c.z > CUT + 4;
    const step = api.coarse ? GS : 1;
    for (let j = from; j < FH; j += step) {
      const v = (c.oy - (j + 0.5) / GS) / c.f;
      const dy = v * cp - sp;
      const dzc = -v * sp - cp;
      for (let i = 0; i < FW; i += step) {
        const u = ((i + 0.5) / GS - W / 2) / c.f;
        const dx = u * cw + dzc * sw;
        const dz = -u * sw + dzc * cw;
        let ink = 0;
        const tc = cut && dz < 0 ? (CUT - c.z) / dz : 0;
        const xc = c.x + dx * tc;
        const yc = c.y + dy * tc;
        if (up && yc > SLAB[0]) {
          if (yc >= SLAB[1]) ink = hisHit(c.x - c.hx, c.y - HIS_UP, c.z, dx, dy, dz);
          else ink = yc > SLAB[1] - 1.2 ? 5 : yc < SLAB[0] + 1.2 ? 3 : 1;
        } else if (xc > WALL[0] && xc < WALL[1]) ink = xc < WALL[0] + 1 || xc > WALL[1] - 1 ? 4 : 1;
        else if (xc < WALL[0]) {
          let t = (GATE.z - c.z) / dz;
          if (!(t > 0)) t = 1e9;
          let y = c.y + dy * t;
          let x = c.x + dx * t;
          let gate = x > -GATE.half && x < GATE.half && y > 0 && y < GATE.h;
          if (dy < 0 && -c.y / dy < t) { t = -c.y / dy; gate = false; }
          // the racks lean back as they go up
          const w = dx > 0 ? 1 : -1;
          const side = (36.5 + 0.3125 * c.y - w * c.x) / (w * dx - 0.3125 * dy);
          let rack = false;
          if (side > 0 && side < t && c.z + dz * side < CUT) { t = side; gate = false; rack = true; }
          // the underside of the rows, as one slope
          const roof = (56 + (c.z + 165) * 0.53 - c.y) / (dy - dz * 0.53);
          if (roof > 0 && roof < t && dy > 0) { t = roof; gate = false; rack = false; }
          if (gate || c.z < GATE.z) ink = bowlPix ? bowlPix.data[((j / GS) | 0) * W + ((i / GS) | 0)] : 0;
          else ink = fromLib(c.x + dx * t, Math.max(0, c.y + dy * t), rack ? again(c.z + dz * t, 14) : c.z + dz * t);
          if (c.z > 26 && !(c.z < GATE.z)) {
            const tp = -c.z / dz;
            if (tp > 0) { const q = c.y + dy * tp; if (q > 0 && q < 40) { const w = fromLib(c.x + dx * tp, q, 0, libProp); if (w !== 9) ink = w; } }
          }
        } else {
          let t = (-87 - c.z) / dz;
          if (!(t > 0)) t = 1e9;
          if (dy < 0 && -c.y / dy < t) t = -c.y / dy;
          const side = (LOCK_X + (dx > 0 ? 40 : -40) - c.x) / dx;
          let row = false;
          if (side > 0 && side < t && c.z + dz * side < CUT) { t = side; row = true; }
          if (dy > 0 && (92 - c.y) / dy < t) { t = (92 - c.y) / dy; row = false; }
          ink = fromLoc(c.x + dx * t, Math.max(0, c.y + dy * t), row ? again(c.z + dz * t, 15) : c.z + dz * t);
          const tp = (12 - c.z) / dz;
          if (tp > 0) { const q = c.y + dy * tp; if (q > 0 && q < 20) { const w = fromLoc(c.x + dx * tp, q, 12, locProp); if (w !== 9) ink = w; } }
        }
        data[j * FW + i] = ink;
        if (step > 1) data[j * FW + i + 1] = data[(j + 1) * FW + i] = data[(j + 1) * FW + i + 1] = ink;
      }
    }
  }

  const HIS_SEAT = { w: W, h: H, tilt: 13, yaw: -90, zoom: 1, oy: OY, closed: true, to: [101, 0, 0] };
  const seatOf = (a, b, t) => ({ w: W, h: H, closed: true, tilt: mix(a.tilt, b.tilt, t), yaw: mix(a.yaw, b.yaw, t), zoom: a.zoom * (b.zoom / a.zoom) ** t, oy: mix(a.oy, b.oy, t), to: (a.to || [0, 0, 0]).map((v, i) => mix(v, (b.to || [0, 0, 0])[i], t)) });
  function drawBowl(s, from) {
    drawRoom(roomPix, s, { power: 1, from });
    drawRoof(roomPix, s, from);
    return roomPix;
  }

  /* Your workouts' stands over the bowl's own rows, coming up out of the grain as you turn to them. */
  function dressStands(out, s, amount, from) {
    if (amount <= 0) return;
    const edge = mix(1.25, -0.3, amount); // it comes in from the side you turn to
    const sp = Math.sin(rad(s.tilt));
    const cp = Math.cos(rad(s.tilt));
    // the same camera in History's own frame: x is the bowl's z, z is 101 - its x
    const yaw = rad(s.yaw + 90);
    const back = HD * cp;
    const ex = Math.sin(yaw) * back + s.to[2];
    const ez = Math.cos(yaw) * back + 101 - s.to[0];
    const ey = HD * sp + s.to[1];
    const sw = Math.sin(yaw);
    const cw = Math.cos(yaw);
    const f = HD * s.zoom;
    const step = api.coarse ? GS : 1;
    for (let j = from * GS; j < FH; j += step) {
      const v = (s.oy - (j + 0.5) / GS) / f;
      const dy = v * cp - sp;
      const dzc = -v * sp - cp;
      for (let i = 0; i < FW; i += step) {
        if (amount < 1 && BAY[((j >> 1) & 3) * 4 + ((i >> 1) & 3)] >= (i / FW - edge) / 0.28) continue;
        const u = ((i + 0.5) / GS - W / 2) / f;
        const ink = hisHit(ex, ey, ez, u * cw + dzc * sw, dy, -u * sw + dzc * cw, true);
        if (ink === 9) continue;
        out.data[j * FW + i] = ink;
        if (step > 1) out.data[j * FW + i + 1] = out.data[(j + 1) * FW + i] = out.data[(j + 1) * FW + i + 1] = ink;
      }
    }
  }

  /* ---------- today's frames ---------- */
  const stood = (t = 1) => gearLayer({ kind: facts.gear.kind, weight: facts.gear.weight, seat: seats.analytics, power: 1, t, fast: t < 1 });
  function still(out, name, land = 1) {
    if (BOWL.includes(name)) {
      const s = seats[name];
      const rect = drawRoom(roomPix, s, { board: { w: 38, y: Math.round(s.oy - (name === "home" ? 64 : 68.5)), l1: facts.lines[name][0], l2: facts.lines[name][1], days: name === "home" ? facts.days : null } });
      drawRoof(roomPix, s);
      upscale(out, roomPix);
      if (name === "analytics" && land > 0) paintLayer(out, stood(land));
      boardOver(out, roomPix, rect);
    } else {
      const pic = drawHall(name, { w: W, h: H, lines: facts.lines[name], cells: name === "library" ? facts.cells : null, earned: facts.earned, ...(name === "history" ? facts.history : {}) });
      out.data.set(pic.data);
    }
  }

  /* The gear on Analytics' platform fades into the grain as the camera leaves. */
  function leaveGear(out, s, keep) {
    if (keep <= 0) return;
    const l = stood();
    const a = seats.analytics;
    const k = s.zoom / a.zoom;
    for (let y = 0; y < FH; y++) {
      const v = Math.floor((y - s.oy * GS) / k + a.oy * GS) - l.y;
      if (v < 0 || v >= l.h) continue;
      for (let x = 0; x < FW; x++) {
        const u = Math.floor((x - W) / k + W) - l.x;
        if (u < 0 || u >= l.w || !l.mask[v * l.w + u] || BAY[((y >> 1) & 3) * 4 + ((x >> 1) & 3)] > keep) continue;
        out.data[y * FW + x] = l.steps[v * l.w + u];
      }
    }
  }

  /* ---------- the moves ---------- */
  const ORDER = ["home", "analytics", "history", "library", "profile"];
  /* The gate's own little bowl (halls.js draws it 0.36 of full size), and the camera going out to it. */
  const [, gy0] = project(lib.s, -GATE.half, GATE.h, GATE.z).map(Math.round);
  const [, gy1] = project(lib.s, GATE.half, 0, GATE.z).map(Math.round);
  const MINI = { w: W, h: H, tilt: 20, yaw: 0, zoom: 0.36, oy: gy0 + (gy1 - gy0) - 6, closed: true };

  /** One frame of the way from `a` to `b` at `t` 0..1 (already eased) into the fine picture. */
  function frame(out, a, b, t, from = 0) {
    if (ORDER.indexOf(a) > ORDER.indexOf(b)) return frame(out, b, a, 1 - t, from);
    if (BOWL.includes(a) && (BOWL.includes(b) || b === "history")) {
      const s = seatOf(seats[a], b === "history" ? HIS_SEAT : seats[b], t);
      upscale(out, drawBowl(s, from));
      if (b === "analytics") leaveGear(out, s, (t - 0.35) / 0.55);
      if (a === "analytics" && b === "history") leaveGear(out, seats.analytics.zoom === s.zoom ? { ...s } : s, 1 - t / 0.16);
      if (b === "history") dressStands(out, s, ramp(0.12, 0.72, t), from);
    } else if (BOWL.includes(a)) {
      // out of the bowl, back through the gate, into the room under the stands
      const q = 1 - t;
      const s = seatOf(MINI, seats[a], ramp(0.1, 1, q) ** 1.15);
      bowlPix = drawBowl(s, from);
      const go = b === "profile" ? clamp01((q - 0.3) / 0.5) : clamp01(q / 0.72);
      const step = b === "profile" ? ramp(0, 0.55, q) : 1;
      const e = go * go * (3 - 2 * go);
      const at = b === "profile" ? between(LOCK, LIB, step) : LIB;
      const c = { ...at, z: mix(at.z, GATE.z - 12, e), y: mix(at.y, 23, ramp(0.25, 0.85, go)), tilt: mix(b === "profile" ? mix(14, 13, step) : 13, 3, ramp(0.2, 0.9, go)), oy: mix(OY, OY - 34, ramp(0.2, 0.9, go)), yaw: b === "profile" ? 16 * Math.sin(Math.PI * step) : 0 };
      if (go >= 1) upscale(out, bowlPix);
      else drawUnder(out, c, { from: from * GS });
      if (a === "analytics") leaveGear(out, s, (q - 0.8) / 0.2);
      bowlPix = null;
    } else {
      if (!MINI.kept) { MINI.kept = makePix(W, H); drawRoom(MINI.kept, MINI, { power: 1 }); }
      if (a === "history") {
        const end = b === "library" ? LIB : LOCK;
        const c = { ...between(LIB, end, t), x: end.x, hx: end.x };
        c.y += HIS_UP * (1 - t);
        c.tilt += 9 * Math.sin(Math.PI * t);
        bowlPix = gateView(c);
        drawUnder(out, c, { up: true, from: from * GS });
      } else {
        const c = between(LIB, LOCK, t);
        c.yaw = -11 * Math.sin(Math.PI * t);
        c.z -= 26 * Math.sin(Math.PI * t);
        bowlPix = gateView(c);
        drawUnder(out, c, { from: from * GS });
      }
      bowlPix = null;
    }
    boards(out, a, b, t);
  }

  /* The little bowl in the gate, moved to where the gate is now. */
  const slid = makePix(W, H);
  function gateView(c) {
    const { sp, cp, sw, cw } = rays(c);
    const x = -c.x;
    const z = GATE.z - c.z;
    const X = x * cw - z * sw;
    const Z = x * sw + z * cw;
    const depth = -(Z * cp + (0 - c.y) * sp);
    const k = c.f / Math.max(10, depth);
    const mx = Math.round(W / 2 + X * k - W / 2);
    const my = Math.round(c.oy - (-c.y * cp - Z * sp) * k) - gy1;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const [q, r] = [i - mx, j - my];
      slid.data[j * W + i] = q >= 0 && q < W && r >= 0 && r < H ? Math.min(8, MINI.kept.data[r * W + q] + (r > gy0 + (gy1 - gy0) * 0.45 ? 1 : 0)) : 1;
    }
    return slid;
  }

  const UP = { home: H - 28 - 64, analytics: OY - 68.5, history: OY - 68.5, library: OY - 68.5, profile: OY - 68.5 };
  function boards(out, a, b, t) {
    const one = t < 0.5 ? a : b;
    const y = mix(UP[a], UP[b], t);
    const spin = Math.abs(Math.cos(Math.PI * clamp01((t - 0.28) / 0.44)));
    if (b === "profile") hang(out, flags, -90 * (1 - ramp(0.55, 1, t)));
    hang(out, hung[one], y - UP[one], spin);
  }

  const MS = (a, b) => {
    const k = [a, b].sort((x, y) => ORDER.indexOf(x) - ORDER.indexOf(y)).join(" ");
    if (k === "home analytics") return b === "analytics" ? 720 : 560;
    if (k === "library profile") return 640;
    return { "home profile": 1050, "analytics profile": 1050, "home library": 860, "analytics library": 860 }[k] || 820;
  };
  return Object.assign(api, { frame, still, glide, ORDER, MS });
}
