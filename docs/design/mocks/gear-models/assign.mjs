import { all } from "./cat.mjs";
const L = (s) => s.split("|").map((x) => x.trim());
/* [key, name, tier, note, lifts by name and/or a rule]. First match wins, so every lift is counted once. */
const isBand = (e) => /band assisted/i.test(e.name) ? false : /^band |with bands?$|speed band|band hamstring|monster walk|hip lift with band/i.test(e.name) && e.now === "peg";
const matNames = L("3/4 Sit-Up|Air Bike|Alternate Heel Touchers|Bent-Knee Hip Raise|Body-Up|Body Tricep Press|Bodyweight Squat|Bottoms Up|Butt-Ups|Butt Lift (Bridge)|Clock Push-Up|Cocoons|Cross-Body Crunch|Crunch - Hands Overhead|Crunches|Dead Bug|Elbow to Knee|Flutter Kicks|Freehand Jump Squat|Frog Sit-Ups|Glute Kickback|Handstand Push-Ups|Hyperextensions With No Hyperextension Bench|Isometric Wipers|Jackknife Sit-Up|Janda Sit-Up|Leg Lift|Leg Pull-In|Oblique Crunches|Oblique Crunches - On The Floor|Plank|Push-Up Wide|Push-Ups - Close Triceps Position|Push Up to Side Plank|Pushups|Pushups (Close and Wide Hand Positions)|Reverse Crunch|Russian Twist|Seated Leg Tucks|Side Bridge|Side Jackknife|Single-Arm Push-Up|Sit-Up|Spider Crawl|Tuck Crunch|Single-Leg Calf Raise|Pike Push-Up|Knee Push-Up|Cossack Squat|Pistol Squat|Sissy Squat|Wall Sit|Tibialis Raise|Hollow Hold|L-Sit|Bodyweight Walking Lunge|Weighted Push-Up|Weighted Crunches|Weighted Sit-Ups - With Bands|Press Sit-Up|Plate Twist|Single Leg Glute Bridge|Reverse Nordic Curl|Otis-Up");
export const DEF = [
  ["hicable", "High cable", "must", "One tower, pulley at the top. Today these are drawn as the lat pulldown with its seat.", (e) => e.now === "pulldown" && !/pulldown behind|lat pulldown$|front lat pulldown|v-bar pulldown|underhand|lat pulldown|crossover|overhead cable curl/i.test(e.name) || e.name === "Kneeling Lat Pulldown"],
  ["mat", "Floor mat", "must", "One mat does all the floor and bodyweight work. A plate lies on it when you add weight.", (e) => matNames.includes(e.name)],
  ["kettlebell", "Kettlebell", "must", "Today a kettlebell lift shows two dumbbells, or a barbell.", (e) => (e.eq === "kettlebells" && e.name !== "Goblet Squat")],
  ["dips", "Dip station", "must", "Added weight hangs from the belt between the bars. Today dips show a pull-up bar.", L("Dips - Chest Version|Dips - Triceps Version|Parallel Bar Dip|Weighted Dip|Knee/Hip Raise On Parallel Bars")],
  ["ezbar", "EZ bar", "must", "The bent curl bar. Today it is a straight bar.", L("EZ-Bar Curl|EZ-Bar Skullcrusher|Close-Grip EZ Bar Curl|Close-Grip EZ-Bar Curl with Band|Close-Grip EZ-Bar Press|Decline EZ Bar Triceps Extension|Lying Close-Grip Barbell Triceps Press To Chin|Lying Triceps Press|Bodyweight Flyes")],
  ["preacher", "Preacher bench", "must", "Sloped arm pad with an EZ bar on it.", L("Preacher Curl|Reverse Barbell Preacher Curls|Spider Curl")],
  ["hipthrust", "Hip thrust bench", "must", "A low bench and a bar with the pad on it. Today it is a bar on the floor.", L("Barbell Hip Thrust|Dumbbell Hip Thrust|Single-Leg Hip Thrust")],
  ["pecdeck", "Pec deck", "must", "You asked for this one. Today it is drawn as the chest press.", L("Butterfly|Reverse Machine Flyes")],
  ["seatedcurl", "Seated leg curl", "must", "Pad over the thighs, roller under the heels. Today it shows the lying one.", L("Seated Leg Curl")],
  ["seatedcalf", "Seated calf raise", "must", "Knee pads and a plate arm.", L("Seated Calf Raise|Barbell Seated Calf Raise|Dumbbell Seated One-Leg Calf Raise")],
  ["csrow", "Chest supported row", "must", "You asked for this one. It also does the row machines.", L("Chest Supported Row|Leverage Iso Row|Leverage High Row|Lying T-Bar Row")],
  ["landmine", "T-bar and landmine", "must", "A bar with one end on the floor. Today it is a plain barbell.", L("T-Bar Row with Handle|Landmine Press|Meadows Row|Bent Over One-Arm Long Bar Row|Bent Over Two-Arm Long Bar Row|One-Arm Long Bar Row|Landmine 180's|Landmine Linear Jammer|Single-Arm Linear Jammer")],
  ["trapbar", "Trap bar", "must", "Today it is a straight bar.", L("Trap Bar Deadlift|Rickshaw Deadlift|Rickshaw Carry|Car Deadlift")],
  ["hips", "Hip in and out machine", "must", "One machine for both the abductor and the adductor.", L("Thigh Abductor|Thigh Adductor")],
  ["assisted", "Assisted pull-up and dip", "must", "Knee pad, handles up top and at the waist.", L("Assisted Pull-Up|Assisted Dip")],
  ["armmachine", "Arm machine", "must", "Seat, arm pad and a lever. Used for both the curl and the triceps machine.", L("Machine Bicep Curl|Machine Preacher Curls|Machine Triceps Extension")],
  ["thrustmachine", "Hip thrust machine", "must", "Back pad, foot plate and a padded roller over the hips.", L("Machine Hip Thrust|Smith Machine Hip Raise").slice(0, 1)],
  ["backext", "Back extension bench", "must", "The 45 degree one.", L("Hyperextensions (Back Extensions)|Single-Leg Back Extension")],
  ["beltsquat", "Belt squat", "must", "You asked for this one. The belt hangs on a plate arm between two steps.", L("Belt Squat")],

  ["flatbench", "Flat bench", "nice", "Hands or feet on a bench. Bench dips show a pull-up bar today.", L("Bench Dips|Weighted Bench Dip|Flat Bench Leg Pull-In|Flat Bench Lying Leg Raise|Seated Flat Bench Leg Pull-In|Incline Push-Up|Incline Push-Up Close-Grip|Incline Push-Up Medium|Incline Push-Up Reverse Grip|Incline Push-Up Wide|Push-Ups With Feet Elevated|Decline Push-Up|Dragon Flag|Copenhagen Plank|Step-up with Knee Raise|Single-Leg High Box Squat")],
  ["band", "Band", "nice", "One big loop band for every band lift.", isBand],
  ["straps", "Rings and straps", "nice", "Rings hanging from a frame, for ring work and strap work.", L("Ring Dips|Inverted Row with Straps|Suspended Fallout|Suspended Push-Up|Suspended Reverse Crunch|Suspended Row|Suspended Split Squat")],
  ["sled", "Sled", "nice", "Push posts and a plate stack.", (e) => /\bsled\b/i.test(e.name) || ["Backward Drag", "Forward Drag with Press"].includes(e.name)],
  ["exball", "Exercise ball", "nice", "Just the ball.", (e) => (e.eq === "exercise ball" && e.now === "peg") || e.name === "Crunch - Legs On Exercise Ball"],
  ["situp", "Sit-up bench", "nice", "Sloped board with foot rollers.", L("Decline Sit-Up|Decline Crunch|Decline Oblique Crunch|Decline Reverse Crunch")],
  ["ghd", "Glute ham bench", "nice", "Round hip pads and a foot plate.", L("Glute Ham Raise|Natural Glute Ham Raise|Floor Glute-Ham Raise|Nordic Curl")],
  ["safetybar", "Safety squat bar", "nice", "The padded bar with handles, in the rack.", L("Safety Bar Squat")],
  ["abwheel", "Ab wheel", "nice", "", L("Ab Roller")],
  ["farmers", "Farmer's handles", "nice", "Two long handles with plates on each end.", L("Farmer's Walk")],
  ["latraise", "Lateral raise machine", "nice", "", L("Machine Lateral Raise")],
  ["abcrunch", "Ab crunch machine", "nice", "", L("Ab Crunch Machine")],
  ["kickback", "Glute kickback machine", "nice", "", L("Machine Glute Kickback")],
  ["standcurl", "Standing leg curl", "nice", "One leg at a time. Today it shows the lying one.", L("Standing Leg Curl")],
  ["pendulum", "Pendulum squat", "nice", "Hangs from the top and swings. Today it shows the hack squat.", L("Pendulum Squat")],
  ["shrug", "Plate-loaded lever", "nice", "Two low handles on plate arms.", L("Leverage Shrug|Leverage Deadlift")],
  ["reversehyper", "Reverse hyper", "nice", "", L("Reverse Hyperextension")],
  ["pullover", "Lat pullover machine", "nice", "", L("Lat Pullover")],
  ["dipmachine", "Seated dip machine", "nice", "", L("Dip Machine")],
  ["rotary", "Rotary torso", "nice", "This one did not come out well. It is hard to tell what it is at a glance.", L("Rotary Torso")],
];
export const FIX = [
  ["belt", "Pull-up bar", L("Hanging Leg Raise|Hanging Pike|Band Assisted Pull-Up|Muscle Up|Kipping Muscle Up")],
  ["cable", "Cable station", L("Cable Crossover|Single-Arm Cable Crossover|Overhead Cable Curl")],
  ["rack", "Squat rack", L("Inverted Row|Bodyweight Mid Row|Rocking Standing Calf Raise")],
  ["floor", "Barbell", L("Barbell Hack Squat|Jefferson Squats|Anti-Gravity Press")],
  ["row", "Cable row", L("Shotgun Row")],
  ["decline", "Decline bench", L("Decline Close-Grip Bench To Skull Crusher")],
  ["incline", "Incline bench", L("Straight Raises on Incline Bench")],
  ["db", "Dumbbells", L("Around The Worlds|External Rotation|Iron Cross|Power Partials|Spell Caster")],
];
export const LEFT = [
  ["Strongman gear", "Tire, stones, log, keg, yoke and so on. Each needs its own model for one rare lift.", L("Atlas Stone Trainer|Atlas Stones|Circus Bell|Conan's Wheel|Crucifix|Keg Load|Log Lift|Power Stairs|Sandbag Load|Tire Flip|Yoke Walk")],
  ["Plate lifts", "Plain plates are the right picture here.", L("Front Plate Raise|Lying Face Down Plate Neck Resistance|Lying Face Up Plate Neck Resistance|Plate Pinch|Standing Olympic Plate Hand Squeeze|Svend Press")],
  ["Odd bits", "Ropes, chains, balance boards, neck gear, a towel, a medicine ball. One or two rare lifts each.", null],
];
const has = (rule, e) => (typeof rule === "function" ? rule(e) : rule.includes(e.name));
const rank = { staple: 0, common: 1, known: 2, rare: 3 };
const names = new Set(all.map((e) => e.name));
for (const [k, , , , r] of DEF) if (Array.isArray(r)) for (const n of r) if (!names.has(n)) throw Error(`${k}: ${n}`);
for (const [k, , r] of [...FIX, ...LEFT.filter((l) => l[2])]) for (const n of r) if (!names.has(n)) throw Error(`${k}: ${n}`);
export const out = {}, fix = {}, left = {};
const seen = new Set();
for (const e of all) {
  // the dumbbell names that say so are fixes, and lists beat rules
  const f = FIX.find(([, , r]) => r.includes(e.name));
  if (f) { (fix[f[0]] ??= []).push(e); seen.add(e); continue; }
  const d = DEF.find(([, , , , r]) => Array.isArray(r) && r.includes(e.name)) ?? DEF.find(([, , , , r]) => typeof r === "function" && has(r, e));
  if (d) { (out[d[0]] ??= []).push(e); seen.add(e); continue; }
  if (e.now !== "peg") continue;
  const l = LEFT.find(([, , r]) => !r || r.includes(e.name));
  (left[l[0]] ??= []).push(e);
}
for (const o of [out, fix, left]) for (const k in o) o[k].sort((a, b) => rank[a.tier] - rank[b.tier] || a.name.localeCompare(b.name));
if (process.argv[1].endsWith("assign.mjs")) {
  const S = { staple: "***", common: "**", known: "*", rare: "" };
  for (const [k, n, t] of DEF) { const l = out[k] || []; const now = {}; for (const e of l) now[e.now] = (now[e.now] || 0) + 1; console.log(`\n${t} ${n} ${l.length} ${JSON.stringify(now)}\n  ${l.map((e) => e.name + S[e.tier]).join(" | ")}`); }
  console.log("\nFIX", FIX.map(([k]) => `${k}: ${(fix[k] || []).map((e) => `${e.name}(${e.now})`).join(", ")}`).join("\n"));
  for (const k in left) console.log("\nLEFT", k, left[k].length, left[k].map((e) => e.name + S[e.tier]).join(" | "));
  const peg = all.filter((e) => e.now === "peg"); const inn = (o) => Object.values(o).flat().filter((e) => e.now === "peg").length;
  const tot = (t) => DEF.filter((d) => d[2] === t).flatMap((d) => out[d[0]] || []);
  console.log({ peg: peg.length, pegModels: inn(out), pegFix: inn(fix), pegLeft: inn(left), models: Object.values(out).flat().length, must: tot("must").length, mustPeg: tot("must").filter((e) => e.now === "peg").length, nice: tot("nice").length, nicePeg: tot("nice").filter((e) => e.now === "peg").length, fix: Object.values(fix).flat().length, nm: DEF.filter((d) => d[2] === "must").length, nn: DEF.filter((d) => d[2] === "nice").length });
}
