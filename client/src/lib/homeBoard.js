/**
 * Home arranged by hand, as pure functions. A "line" is one row of the
 * board: one section id, or two that share it. Saved rows <-> lines, the
 * moves, and the hit-test for a carried card.
 */

/** `[["start"], ["week", "beat"]]` for the shown rows of a saved layout. */
export function toLines(rows) {
  const lines = [];
  for (const row of rows) {
    if (!row.on) continue;
    const last = lines[lines.length - 1];
    if (row.join && last && last.length < 2) last.push(row.id);
    else lines.push([row.id]);
  }
  return lines;
}

/**
 * Back to saved rows. Ids not in `lines` are hidden, and keep their place:
 * each stays under the line of the nearest shown card that came before it.
 * `moved` is the card being moved, which must not drag hidden ones along.
 */
export function toRows(lines, rows, moved = null) {
  const lineOf = new Map(lines.flatMap((line, i) => line.map((id) => [id, i])));
  const still = JSON.stringify(lines) === JSON.stringify(toLines(rows));
  const under = new Map();
  let at = -1;
  for (const { id } of rows) {
    if (!lineOf.has(id)) under.set(at, [...(under.get(at) || []), { id, on: false }]);
    else if (still || id !== moved) at = lineOf.get(id);
  }
  return [
    ...(under.get(-1) || []),
    ...lines.flatMap((line, n) => [
      ...line.map((id, i) => (i ? { id, on: true, join: true } : { id, on: true })),
      ...(under.get(n) || []),
    ]),
  ];
}

export function removeId(lines, id) {
  return lines.map((line) => line.filter((x) => x !== id)).filter((line) => line.length > 0);
}

/** Put `id` on its own line before line `n` (counted without `id`). */
export function insertLine(lines, id, n) {
  const next = removeId(lines, id);
  next.splice(Math.max(0, Math.min(n, next.length)), 0, [id]);
  return next;
}

/** Share line `n` (counted without `id`) on side "l" or "r". A full line refuses. */
export function joinLine(lines, id, n, side) {
  const next = removeId(lines, id);
  if (!next[n] || next[n].length > 1) return lines;
  next[n] = side === "l" ? [id, ...next[n]] : [...next[n], id];
  return next;
}

export function hide(lines, id, locked = []) {
  return locked.includes(id) ? lines : removeId(lines, id);
}

/**
 * Bring a hidden card back where it was. `mate` is `{ id, side }` when it
 * left a pair: they pair up again if that card is still alone next to it.
 */
export function restore(rows, id, mate = null) {
  const back = rows.map((r) => (r.id === id ? { id, on: true } : r));
  const lines = toLines(back);
  if (!mate) return back;
  const i = lines.findIndex((line) => line.includes(id));
  const k = lines.findIndex((line) => line.length === 1 && line[0] === mate.id);
  if (k < 0 || Math.abs(i - k) !== 1) return back;
  return toRows(joinLine(lines, id, k > i ? k - 1 : k, mate.side), back, id);
}

/** One step up (-1) or down (1). A card in a pair steps out onto its own line. */
export function moveVertical(lines, id, dir) {
  const i = lines.findIndex((line) => line.includes(id));
  if (i < 0) return lines;
  if (lines[i].length > 1) {
    const next = lines.map((line) => line.filter((x) => x !== id));
    next.splice(dir < 0 ? i : i + 1, 0, [id]);
    return next;
  }
  const k = i + dir;
  if (k < 0 || k >= lines.length) return lines;
  const next = [...lines];
  [next[i], next[k]] = [next[k], next[i]];
  return next;
}

/** Left (-1) or right (1): swap sides in a pair, else join a lone neighbour. */
export function moveSideways(lines, id, dir, noJoin = []) {
  const i = lines.findIndex((line) => line.includes(id));
  if (i < 0) return lines;
  const side = dir < 0 ? "l" : "r";
  const pairWith = (other) => (side === "l" ? [id, other] : [other, id]);
  if (lines[i].length > 1) {
    const next = [...lines];
    next[i] = pairWith(lines[i].find((x) => x !== id));
    return next;
  }
  if (noJoin.includes(id)) return lines;
  const free = (k) => lines[k]?.length === 1 && !noJoin.includes(lines[k][0]);
  const k = free(i + 1) ? i + 1 : free(i - 1) ? i - 1 : -1;
  if (k < 0) return lines;
  const next = [...lines];
  next[Math.min(i, k)] = pairWith(lines[k][0]);
  next.splice(Math.max(i, k), 1);
  return next;
}

/** Screen-only split: a line holding a `full` id becomes two lines. */
export function splitFull(lines, full) {
  const splits = [];
  const out = [];
  for (const line of lines) {
    if (line.length > 1 && line.some((id) => full.includes(id))) {
      splits.push(line);
      out.push([line[0]], [line[1]]);
    } else out.push(line);
  }
  return { lines: out, splits };
}

/** Put split pairs back wherever their two halves are still neighbours. */
export function rejoin(lines, splits) {
  const next = [...lines];
  for (const [a, b] of splits) {
    const i = next.findIndex((line) => line.length === 1 && line[0] === a);
    if (i >= 0 && next[i + 1]?.length === 1 && next[i + 1][0] === b) next.splice(i, 2, [a, b]);
  }
  return next;
}

/**
 * What a carried card is aimed at. `boxes` is one rect per resting line
 * (the layout without the carried card), so targets never run from the
 * finger. A lone line: top quarter before, bottom quarter after, middle
 * joins on the finger's side. A full (or unjoinable) line: halves.
 *
 * @param {{ left:number, top:number, width:number, height:number, joinable:boolean }[]} boxes
 */
export function pickTarget(boxes, px, py, gap = 12) {
  for (let i = 0; i < boxes.length; i += 1) {
    let n = i;
    let box = boxes[n];
    if (py > box.top + box.height + gap / 2) continue;
    /* Two lines can sit side by side (Start | Up next on desktop). */
    const beside = boxes[n + 1];
    if (beside && beside.top === box.top && px > box.left + box.width) {
      n += 1;
      box = beside;
    }
    const f = (py - box.top) / box.height;
    if (!box.joinable) return { kind: "row", at: f < 0.5 ? n : n + 1 };
    if (f < 0.25) return { kind: "row", at: n };
    if (f > 0.75) return { kind: "row", at: n + 1 };
    return { kind: "pair", at: n, side: px > box.left + box.width / 2 ? "r" : "l" };
  }
  return { kind: "row", at: boxes.length };
}
