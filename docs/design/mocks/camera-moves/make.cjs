// The app's own room code with small hooks for a free camera, joined into one script.
const fs=require("fs"),d=__dirname+"/../../../../client/src/components/arena/room/";
const P={
"room.js":[
["  const mx = width / 2;\n  return {\n    sp,\n    sw,","  const mx = width / 2;\n  const [tx, ty, tz] = to;\n  return {\n    sp,\n    sw,\n    away: (x, z) => ((x - tx) * sw + (z - tz) * cw + tx * sw + tz * cw) / (1 + 0.3 * Math.abs(sw)),"],
["function seatCam({ w: width, tilt, yaw, zoom: zm, oy })","function seatCam({ w: width, tilt, yaw, zoom: zm, oy, to = [0, 0, 0] })"],
["    at(x, y, z) {\n","    at(x, y, z) {\n      x -= tx;\n      y -= ty;\n      z -= tz;\n"],
["      const t = (-HD * sp) / dy;","      const t = -(HD * sp + ty) / dy;"],
["      return [X * cw + Z * sw, -X * sw + Z * cw];","      return [X * cw + Z * sw + tx, -X * sw + Z * cw + tz];"],
["out.push([n[0], h * rise(closed, n[1]), n[1], k,","out.push([n[0], h, n[1], k,"],
["{ power = 1, towers = [1, 1], board = null, dim = 1, from = 0 } = {}","{ power = 1, towers = [1, 1], board = null, dim = 1, from = 0, only = false } = {}"],
["  /* floor, air, beams */","  if (!only) {\n  /* floor, air, beams */"],
["  if (!board) return null;","  }\n  if (!board) return null;"],
["Math.max(h > 1 && h < 20 ? 0.2 : 0, rise(closed, z))","Math.max(h > 1 && h < 20 ? 0.2 : 0, rise(closed, C.away(x, z)))"],
["    if (c[3] < 10 || (closed && c[2] > 12)) continue;\n    const [x, y] = C.at(c[0], c[1], c[2]);","    if (c[3] < 10 || (closed && C.away(c[0], c[2]) > 12)) continue;\n    const [x, y] = C.at(c[0], c[1] * rise(closed, C.away(c[0], c[2])), c[2]);"],
["    if (c[3] >= 10 || c[4] > 0.93) continue;\n    const [x, y] = C.at(c[0], c[1], c[2]);","    if (c[3] >= 10 || c[4] > 0.93) continue;\n    const [x, y] = C.at(c[0], c[1] * rise(closed, C.away(c[0], c[2])), c[2]);"],
["if (!closed || zm > 0.9 || W > 130) {","if (!closed || zm > 0.9 || W > 130 || s.yaw) {"],
["  const cans = [-38, 38].map((x) => C.at(x, 114, 0).map(Math.round));","  const cw = Math.cos((s.yaw * Math.PI) / 180);\n  const cans = [-38, 38].map((x) => C.at(x * cw, 114, -x * C.sw).map(Math.round));"],
],
"halls.js":[
["function weightRoom({ w, h, power }) {","function weightRoom({ w, h, power, reach: rackEnd = 30 }) {"],
["  const to = 30;\n","  const to = rackEnd;\n"],
["  paintLayer(fine, gearLayer({ kind: \"floor\", weight: 225, seat: s, power, turn: -24 }));\n  return { fine };","  const plain = { ...fine, data: fine.data.slice() };\n  paintLayer(fine, gearLayer({ kind: \"floor\", weight: 225, seat: s, power, turn: -24 }));\n  return { fine, plain, s };"],
["  // the bench\n","  furnish(fine, s, back, power, (x, z) => z < zf + 14);\n  const plain = { ...fine, data: fine.data.slice() };\n  back.length = 0;\n  // the bench\n"],
["  return { fine, shelf: project","  return { fine, plain, s, shelf: project"],
["workouts = 0, weeks = 0, earned = [] }) {","workouts = 0, weeks = 0, earned = [], bare = false }) {"],
["  // the board hangs in front of everything\n","  if (bare) return fine;\n  // the board hangs in front of everything\n"],
]};
const read=f=>{let s=fs.readFileSync(d+f,"utf8");for(const[a,b]of P[f]||[]){if(s.split(a).length!==2)throw new Error(f+": "+(s.split(a).length-1)+" x "+a.slice(0,70));s=s.replace(a,()=>b)}return s};
const extra={"halls.js":["weightRoom","lockerRoom","board","flag","underSeat"]};
const strip=s=>s.replace(/^import [^;]*;/gm,"").replace(/^export \{[^}]*\};/gm,"").replace(/^export /gm,"");
const names=(s,f)=>[...s.matchAll(/^export (?:const|function|let) (\w+)/gm)].map(m=>m[1]).concat([...s.matchAll(/^export \{([^}]*)\};/gm)].flatMap(m=>m[1].split(",").map(x=>x.trim()).filter(Boolean)),extra[f]||[]);
const need=s=>[...s.matchAll(/^import \{([^}]*)\} from "\.\/(\w+)\.js"/gm)].map(m=>`const {${m[1]}} = ${m[2].toUpperCase()}_ROOM;`).join("\n");
const mod=f=>{const s=read(f);return `const ${f.split(".")[0].toUpperCase()}_ROOM = (() => {\n${need(s)}\n${strip(s)}\nreturn { ${names(s,f).join(", ")} };\n})();`};
exports.rooms=["pix.js","room.js","gear.js","cat.js","keepsakes.js","halls.js"].map(mod).join("\n")+"\nconst ROOMS = { ...PIX_ROOM, ...ROOM_ROOM, ...GEAR_ROOM, ...KEEPSAKES_ROOM, ...HALLS_ROOM };";
exports.moves=()=>fs.readFileSync(__dirname+"/moves.js","utf8");
if(require.main===module)fs.writeFileSync(__dirname+"/index.html",fs.readFileSync(__dirname+"/page.html","utf8").replace("/*ROOMS*/",()=>exports.rooms).replace("/*MOVES*/",exports.moves).replace("/*FACTS*/",()=>fs.readFileSync(__dirname+"/facts.js","utf8")));
