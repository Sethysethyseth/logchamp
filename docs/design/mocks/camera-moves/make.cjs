// The app's own room code with small hooks for a free camera, joined into one script.
const fs=require("fs"),d=__dirname+"/../../../../client/src/components/arena/room/";
const P={
"room.js":[],
"halls.js":[
["const underSeat = ({ w, h, tilt }) => ({ w, h, tilt, yaw: 0, zoom: 1, oy: h - FLOOR_ROWS, closed: true });","/* How near the camera is: 1 and 0 where the app has it. */\nconst DOLLY = { zoom: 1, up: 0 };\nconst underSeat = ({ w, h, tilt }) => ({ w, h, tilt, yaw: 0, zoom: DOLLY.zoom, oy: h - FLOOR_ROWS - DOLLY.up, closed: true });"],
["const dx = (i + 0.5 - s.w / 2) / HD;","const dx = (i + 0.5 - s.w / 2) / HD / s.zoom;"],
["const v = (s.oy - j - 0.5) / HD;","const v = (s.oy - j - 0.5) / HD / s.zoom;"],
["f: HD / (s.w / 2) };","f: (HD * s.zoom) / (s.w / 2) };"],
["x: Math.round(s.w / 2) + q * 38, y: Math.round(s.oy - 62) }));","x: Math.round(s.w / 2) + Math.round(q * 38 * s.zoom), y: Math.round(s.oy - 62 * s.zoom) }));"],
["const [m, y] = [s.w / 2, Math.round(s.oy - 62)];","const [m, y] = [s.w / 2, Math.round(s.oy - 62 * s.zoom)];"],
["const out = [{ x: Math.round(m) + q * 38, y: y + 6 }, { x: Math.round(m) + q * 47, y: y + 2 }];","const at = (n) => Math.round(m) + Math.round(q * n * s.zoom);\n    const out = [{ x: at(38), y: y + 6 }, { x: at(47), y: y + 2 }];"],
["out.push({ x: Math.round(m) + q * far, y: y + 3 });","out.push({ x: at(far), y: y + 3 });"],
["const sizeAt = (r) => NEAR * SHRINK ** r;","const sizeAt = (r) => DOLLY.zoom * NEAR * SHRINK ** r;"],
["const climb = (r) => (ROW_UP","const climb = (r) => (DOLLY.zoom * ROW_UP"],
["const front = Math.round(s.oy + 7);","const front = Math.round(s.oy + 7 * s.zoom);"],
["(dx / 52) ** 2 * (7 - r * 0.32)","(dx / (52 * s.zoom)) ** 2 * (7 - r * 0.32) * s.zoom"],
["zoom: 0.36, oy: gh - 6","zoom: 0.36 * s.zoom, oy: gh - 6"],
["workouts = 0, weeks = 0, earned = [] }) {","workouts = 0, weeks = 0, earned = [], bare = false }) {"],
["  // the board hangs in front of everything\n","  if (bare) return fine;\n  // the board hangs in front of everything\n"],
["const key = JSON.stringify(size);","const key = JSON.stringify([size, DOLLY]);"],
]};
const read=f=>{let s=fs.readFileSync(d+f,"utf8");for(const[a,b]of P[f]||[]){if(s.split(a).length!==2)throw new Error(f+": "+(s.split(a).length-1)+" x "+a.slice(0,70));s=s.replace(a,()=>b)}return s};
const extra={"halls.js":["board","flag","underSeat","DOLLY"]};
const strip=s=>s.replace(/^import [^;]*;/gm,"").replace(/^export \{[^}]*\};/gm,"").replace(/^export /gm,"");
const names=(s,f)=>[...s.matchAll(/^export (?:const|function|let) (\w+)/gm)].map(m=>m[1]).concat([...s.matchAll(/^export \{([^}]*)\};/gm)].flatMap(m=>m[1].split(",").map(x=>x.trim()).filter(Boolean)),extra[f]||[]);
const need=s=>[...s.matchAll(/^import \{([^}]*)\} from "\.\/(\w+)\.js"/gm)].map(m=>`const {${m[1]}} = ${m[2].toUpperCase()}_ROOM;`).join("\n");
const mod=f=>{const s=read(f);return `const ${f.split(".")[0].toUpperCase()}_ROOM = (() => {\n${need(s)}\n${strip(s)}\nreturn { ${names(s,f).join(", ")} };\n})();`};
exports.rooms=["pix.js","room.js","gear.js","cat.js","keepsakes.js","halls.js"].map(mod).join("\n")+"\nconst ROOMS = { ...PIX_ROOM, ...ROOM_ROOM, ...GEAR_ROOM, ...KEEPSAKES_ROOM, ...HALLS_ROOM };";
exports.moves=()=>fs.readFileSync(__dirname+"/moves.js","utf8");
if(require.main===module)fs.writeFileSync(__dirname+"/index.html",fs.readFileSync(__dirname+"/page.html","utf8").replace("/*ROOMS*/",()=>exports.rooms).replace("/*MOVES*/",exports.moves).replace("/*FACTS*/",()=>fs.readFileSync(__dirname+"/facts.js","utf8")));
