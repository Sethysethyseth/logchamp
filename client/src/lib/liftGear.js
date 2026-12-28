/* What goes on the arena's platform for a lift, and what the LED board calls
 * it, both read from the exercise's name alone. Imports nothing. */

const NAMED = {
  "Barbell Bench Press": "BENCH",
  "Barbell Squat": "SQUAT",
  "Barbell Deadlift": "DEADLIFT",
  "Bent Over Barbell Row": "ROW",
  "Close-Grip Bench Press": "CG BENCH",
  "Romanian Deadlift": "RDL",
  "Standing Military Press": "PRESS",
  "Incline Dumbbell Press": "INC PRESS",
  Pullups: "PULLUPS",
  "Seated Cable Rows": "CABLE ROW",
  "Wide-Grip Lat Pulldown": "PULLDOWN",
  "Assisted Pull-Up": "PULL-UP",
  "Neutral Grip Pull-Up": "PULL-UP",
  "Kneeling Lat Pulldown": "PULLDOWN",
  "Weighted Dip": "DIP",
  "Weighted Push-Up": "PUSH-UP",
  "Knee Push-Up": "PUSH-UP",
  "Pike Push-Up": "PUSH-UP",
  "Seated Cable Fly": "CABLE FLY",
  "Paused Bench Press": "BENCH",
  "Cable Triceps Kickback": "KICKBACK",
  "Machine Glute Kickback": "KICKBACK",
  "Cross-Body Cable Triceps Extension": "TRI EXT",
  "Barbell Reverse Lunge": "REV LUNGE",
  "Lateral Lunge": "LAT LUNGE",
  "Safety Bar Squat": "SSB SQUAT",
  "Front Foot Elevated Split Squat": "SPLIT SQ",
  "Hack Squat Calf Raise": "CALF",
  "Single-Leg Romanian Deadlift": "1-LEG RDL",
  "B-Stance Romanian Deadlift": "B-ST RDL",
  "Machine Hip Thrust": "THRUST",
  "Dumbbell Hip Thrust": "THRUST",
  "Reverse Nordic Curl": "NORDIC",
  "Decline Sit-Up": "SIT-UP",
  "Toes to Bar": "TOES2BAR",
  "Triceps Pushdown": "PUSHDOWN",
  "Triceps Pushdown - Rope Attachment": "PUSHDOWN",
  "Triceps Pushdown - V-Bar Attachment": "PUSHDOWN",
  "Reverse Grip Triceps Pushdown": "PUSHDOWN",
  "Single-Arm Triceps Pushdown": "PUSHDOWN",
  "Cable Incline Pushdown": "PUSHDOWN",
  "Rope Straight-Arm Pulldown": "PULLDOWN",
  "Cable Crunch": "CRUNCH",
  "Rope Crunch": "CRUNCH",
  "Standing Rope Crunch": "CRUNCH",
  "Kneeling Cable Crunch With Alternating Oblique Twists": "CRUNCH",
  "Bosu Ball Cable Crunch With Side Bends": "CRUNCH",
  "One-Arm High-Pulley Cable Side Bends": "SIDE BEND",
  "Kneeling High Pulley Row": "HIGH ROW",
  "Kneeling Single-Arm High Pulley Row": "HIGH ROW",
  "High Cable Curls": "HIGH CURL",
  "Belt Squat": "BELT SQ",
  "Barbell Hip Thrust": "THRUST",
  "Hip Thrust": "THRUST",
  "Single-Leg Hip Thrust": "1-LEG HIP",
  "Chest Supported Row": "CHEST ROW",
  "Leverage High Row": "HIGH ROW",
  "Leverage Iso Row": "ISO ROW",
  "Lying T-Bar Row": "T-BAR ROW",
  "Machine Bicep Curl": "CURL",
  "Machine Preacher Curls": "PREACHER",
  "Machine Triceps Extension": "TRI EXT",
  "Assisted Dip": "DIP",
  "Single-Leg Back Extension": "BACK EXT",
  "Hyperextensions (Back Extensions)": "BACK EXT",
  "Reverse Hyperextension": "REV HYPER",
  "Seated Calf Raise": "CALF",
  "Seated Leg Curl": "LEG CURL",
  "Standing Leg Curl": "LEG CURL",
  "Lat Pullover": "PULLOVER",
  "Machine Lateral Raise": "LAT RAISE",
  "Reverse Machine Flyes": "REAR FLY",
  "Thigh Abductor": "ABDUCTOR",
  "Thigh Adductor": "ADDUCTOR",
  "Leverage Deadlift": "DEADLIFT",
  "Leverage Shrug": "SHRUG",
  "Parallel Bar Dip": "DIP",
  "Lying Triceps Press": "TRI PRESS",
  "Backward Drag": "SLED DRAG",
  "EZ-Bar Skullcrusher": "SKULL",
  "Decline EZ Bar Triceps Extension": "TRI EXT",
};
const LED = new Map(Object.entries(NAMED).map(([name, led]) => [name.toLowerCase(), led]));
const LED_MAX = 9;
/* Long openers, shortened so the lift itself still fits. */
const SHORT = [
  [/\bCLOSE[- ]GRIP\b/g, "CG"],
  [/\bWIDE[- ]GRIP\b/g, "WG"],
  [/\b(SINGLE|ONE)[- ]LEG(GED)?\b/g, "1-LEG"],
  [/\b(SINGLE|ONE)[- ]ARM(ED)?\b/g, "1-ARM"],
  [/\bSTIFF[- ]LEG(GED)?\b/g, "STIFF"],
];

/** The board's name for a lift: at most 9 characters, never cut inside a word when another word fits. */
export function boardName(name) {
  const full = String(name ?? "").trim();
  const known = LED.get(full.toLowerCase());
  if (known) return known;
  const words = SHORT.reduce((text, [long, short]) => text.replace(long, short), full.toUpperCase())
    .replace(/\s-\s(MEDIUM GRIP)\b/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(BARBELL|DUMBBELLS?|KETTLEBELLS?)\b/g, " ")
    .replace(/[^A-Z0-9+.':\-\s]/g, " ")
    .split(/\s+/)
    .filter((w) => /[A-Z0-9]/.test(w));
  let out = "";
  for (const word of words) {
    if (!out && word.length > LED_MAX) continue;
    const next = out ? `${out} ${word}` : word;
    if (next.length > LED_MAX) break;
    out = next;
  }
  return out || (words[0] ?? "").slice(0, LED_MAX);
}

const PULLUP = /pull[- ]?ups?\b|chin[- ]?ups?\b|\bchins?\b|dead ?hang|toes to bar/;
const PULLDOWN = /pull[- ]?downs?\b|push[- ]?downs?\b|high[- ](pulley|cable)|face pull|overhead cable|cable crunch|rope crunch/;
const CROSSOVER = /cable cross[- ]?over/;
const SEATED_ROW = /(seated|elevated).*\brows?\b|cable rows?$/;
/* Lifts done with dumbbells that do not say so. */
const UNNAMED_DUMBBELL =
  /hammer curl|concentration curl|inner[- ]biceps|zottman|goblet|\barnold\b|lateral raise|side lateral|rear delt raise|deltoid raise|reverse fly|cuban press|see-saw press|tate press|hex press|squeeze press|^y[- ]raise|lateral lunge|curtsy|front foot elevated|(b-stance|kickstand|single-leg|one-leg) (romanian|rdl)|suitcase|seated triceps press|middle back shrug/;
const NOT_RACKED = /bodyweight|body weight|freehand|^(?!.*weighted).*sissy|^(narrow stance )?hack squats?|sit squat|^split squats?$|pistol|suspended|single-leg|\bair squat|cossack/;
const PRESS_OVERHEAD = /\b(military|overhead|shoulder|push|strict|bradford|z)\b.*\bpress|press behind|bradford|\bohp\b/;
const BENCH = /bench press|floor press|board press|pin press|\bjm press|\bneck press|^((flat|incline|decline|close[- ]grip|paused) )*bench$/;
const FROM_FLOOR = /deadlift|\brdl\b|\brows?\b|curl|shrug|hip thrust|glute bridge|rack pull|barbell|ez[- ]?bar|long bar|t-bar|landmine|pullover|stiff[- ]leg|bench pull|straight bar|jammer|rack delivery|car drivers/;

/* Names that point at gear the lift does not use: no rack, bar or dip belt here. */
const OWN_MACHINE = /belt squat|chest[- ]supported|nordic|assisted dips?\b|^assisted (pull|chin)|^single-leg hip thrust|plate[- ]loaded (?!lat pull)|^lat pullover/;

/* Machines with a model of their own, first match wins. A free weight, a band
   or a ball in the name means it is not the machine. */
const NOT_A_MACHINE = /barbell|\bbands?\b|\bball\b|sled|suspended|bodyweight/;
const MACHINES = [
  ["smith", /\bsmith\b/],
  ["legpress", /leg press|calf press/],
  ["hack", /hack squat|machine squat|squat machine|pendulum squat|\bv-squat/],
  ["legext", /(leg|knee|quad) extensions?/],
  ["legcurl", /(leg|hamstring) curls?/],
  ["calf", /^standing calf raises?|calf[- ]machine|(machine|machine standing) calf raise|^(?!.*seated).*calf raise machine/],
  ["shoulder", /(machine|leverage).*shoulder.*press|(shoulder|overhead) press machine/],
  ["chest", /(machine|leverage|iso-?lateral).*(chest|bench) (press|fl(y|ye|ies|yes)\b)|chest (press|fly) machine|^((seated|incline|decline) )?chest press$|butterfly|pec[- ]?dec|machine fl(y|ye|ies|yes)\b/],
];
/* Cable lifts pulled up from the floor; the rest are pushed or pulled out from the chest. */
const LOW_CABLE = /\blow\b|low[- ]pulley|curl|upright|deadlift|kickback|pull[- ]through|shrug|raise|lateral|adduction|abduction|triceps|overhead|reverse crunch/;

/* Names that say their gear, first match wins. A row's third pattern takes a
   name back out. The first rows are single lifts nothing in their name gives away. */
const NOT_ON_A_MAT = /barbell|cable|rope|pulley|machine|leverage|ball\b|plyo|depth jump|gorilla|weighted sissy/;
const BY_NAME = [
  ["belt", /muscle[- ]?ups?\b|^hanging (leg|knee|pike)|^band assisted (pull|chin)/],
  ["cable", /cable cross[- ]?over|overhead cable curl/, /\blow\b/],
  ["hicable", /push[- ]?downs?\b|face pull|(cable|rope) crunch|high[- ](pulley|cable)|overhead cable|straight[- ]arm .*pull[- ]?down|^kneeling lat pull/, /\bbands?\b/],
  ["rack", /^(inverted|bodyweight mid) row$|rocking standing calf/],
  ["floor", /barbell hack squat|jefferson squat|anti-gravity press|(swiss|football|multi[- ]?grip) bar row/],
  ["decline", /bench to skull crusher/],
  ["incline", /^straight raises on incline/],
  ["row", /^shotgun row/],
  ["db", /^(around the worlds|external rotation|iron cross|power partials|spell caster)$/],

  ["kettlebell", /kettlebell|\bkb\b|^alternating (floor press|hang clean|renegade row)|^bent press|^bottoms-up clean|^leg-over floor press|^lunge pass through/],
  ["straps", /\brings? (dip|row|push|fly|pull)|with straps|^suspended|\btrx\b/],
  ["sled", /\bsled\b|^(backward|forward) drag|prowler (push|pull|drag)/, /leg press/],
  ["exball", /(exercise|stability|swiss) ball|physioball|^ball leg curl|^weighted ball|on (a|the) ball\b|^downward facing balance/, /cable|stretch/],
  ["ezbar", /\be-?z\b|skull ?crushers?\b|^lying (close-grip barbell )?triceps press|^bodyweight flyes/, /preacher|\bband skull|cable/],
  ["mat", /weighted sit-ups - with bands/],
  ["band", /^(speed )?bands?\b|\bwith bands?$|band hamstring|^monster walk/, /barbell|(squat|deadlift|rack pull) with bands/],

  ["beltsquat", /belt squat/],
  ["pendulum", /pendulum/],
  ["safetybar", /safety (squat )?bar|\bssb\b/],
  ["trapbar", /\b(trap|hex)[- ]bar\b|rickshaw|car deadlift/],
  ["farmers", /farmer/],
  ["abwheel", /\bab[- ](roller|wheel)|^ab rollouts?$/],
  ["thrustmachine", /machine (hip thrust|glute bridge)|(hip thrust|glute bridge) machine|glute drive/],
  ["hipthrust", /hip thrusts?\b/, /cable/],
  ["reversehyper", /reverse hyper/],
  ["ghd", /glute[- ]ham|\bghd\b|nordic/, /reverse nordic/],
  ["backext", /back extensions?\b|^hyperextensions?$|roman chair|lower back machine/],
  ["seatedcurl", /seated (leg|hamstring) curl/],
  ["standcurl", /standing (leg|hamstring) curl/],
  ["seatedcalf", /seated.*calf (raise|press|machine)/, /barbell/],
  ["hips", /(thigh|hip) (ab|ad)ductor|machine.*(ab|ad)duct|(ab|ad)duct(or|ion)s? machine|^(seated )?hip (ab|ad)duction$|(standing|multi)[- ]hip machine/],
  ["assisted", /^(machine )?assisted (pull|chin|dip)|assisted (pull[- ]?up|chin[- ]?up|dip).*machine|gravitron/],
  ["pecdeck", /butterfly|\bpec[- ]?dec|(machine|delt|chest|pec) (rear delt |reverse |chest )?fl(y|ye|ies|yes) ?(machine)?$|rear delt machine/, /cable|barbell/],
  ["dipmachine", /\bdips? machine|machine (seated |triceps? )?dips?\b|^seated dips?$/],
  ["pullover", /^lat pullover|pullover machine|machine pullover/],
  ["latraise", /machine (side )?lat(eral)? raise|lat(eral)? raise machine/],
  ["abcrunch", /\bcrunch machine|machine (ab(dominal)? )?crunch|^ab machine/],
  ["kickback", /machine (glute )?kick ?back|kick ?back machine/],
  ["rotary", /rotary torso|torso (rotation|twist)s? machine/],
  ["armmachine", /machine (biceps?|preacher|triceps?|arm) (curl|extension)|\b(biceps?|preacher|triceps?|arm)( curl| extension)? machine/],
  ["shrug", /(leverage|plate[- ]loaded|^machine) (shrug|deadlift)|(^| )(shrug|deadlift) machine/],
  ["csrow", /chest[- ]supported|leverage (iso|high) row|lying t-bar|(^machine|hammer strength|iso[- ]?lateral|plate[- ]loaded).*\brows?\b|\brow machine/],
  ["landmine", /landmine|\bt[- ]?bar\b|meadows row|long bar row|linear jammer|viking press/],
  ["preacher", /preacher|^spider curl/, /cable|machine|zottman/],

  ["flatbench", /bench dips?\b|flat bench (lying )?leg|(incline|decline) push[- ]?ups?|feet elevated|dragon flag|copenhagen|step-up with knee|high box squat/, /depth jump/],
  ["dips", /\bdips?\b|on parallel bars|captain'?s chair/, /machine|cable|squat/],
  ["situp", /^decline .*(sit[- ]?up|crunch)/, /cable/],
  ["mat", /\bplanks?\b|(push|sit)[- ]?ups?\b|crunch|russian twist|dead bug|hollow (hold|body)|\bl-sit\b|flutter kick|heel touch|(cross-)?elbow to knee|jackknife|cocoons|wipers|otis-up|butt-ups|body-up|bottoms up$|air bike$/, NOT_ON_A_MAT],
  ["mat", /\bleg (lift|pull-in|tucks)|^(lying |straight )*leg raises?$|hip raise|(side |\(|glute )bridge\b|glute kickback|wall sit|cossack|pistol squat|sissy squat|tibialis raise|reverse nordic|body(weight)? (squat|walking lunge|tricep press)|freehand|^single-leg calf raise|plate twist|spider crawl|with no hyperextension/, NOT_ON_A_MAT],
];

/** The gear a lift is done on: a key of GEAR in components/arena/room/gear.js. */
export function gearFor(name) {
  const n = String(name ?? "").toLowerCase();
  if (/dumbbell|\bdb\b/.test(n)) return "db";
  if (/\bsmith\b/.test(n) && !NOT_A_MACHINE.test(n)) return "smith";
  const own = BY_NAME.find(([, says, but]) => says.test(n) && !but?.test(n));
  if (own) return own[0];
  if (/bulgarian split/.test(n)) return "db";
  if (!NOT_A_MACHINE.test(n)) {
    const machine = MACHINES.find(([, names]) => names.test(n));
    if (machine) return machine[0];
  }
  if (OWN_MACHINE.test(n)) return "peg";
  if (/machine|leverage|^band\b|- with bands/.test(n)) return PULLDOWN.test(n) ? "pulldown" : "peg";
  if (PULLUP.test(n) && !/\bto chin\b|chin to\b/.test(n)) return "belt";
  if (PULLDOWN.test(n) || (CROSSOVER.test(n) && !/\blow\b/.test(n))) return "pulldown";
  if (SEATED_ROW.test(n) && !/inverted|sled|upright/.test(n)) return "row";
  if (/cable|pulley|pallof|bayesian|^pull[- ]through|triceps overhead extension with rope/.test(n)) return (LOW_CABLE.test(n) && !/cross-body/.test(n)) || /bayesian/.test(n) ? "lowcable" : "cable";
  if (UNNAMED_DUMBBELL.test(n) && !/barbell/.test(n)) return "db";

  if (!NOT_RACKED.test(n)) {
    if (/squat|good[- ]?morning/.test(n)) return "rack";
    if (/barbell.*(lunge|step[- ]?up|calf raise)|(lunge|step[- ]?up).*barbell|back lunge/.test(n)) return "rack";
  }
  if (/\bdips?\b/.test(n)) return "belt";
  if (/\b(clean|snatch|jerk)\b/.test(n)) return "floor";
  if (PRESS_OVERHEAD.test(n) && !/triceps|leg press|push[- ]?up/.test(n)) return "stand";
  if (/floor press/.test(n)) return "floor";
  if (BENCH.test(n)) return /\bincline\b/.test(n) ? "incline" : /\bdecline\b/.test(n) ? "decline" : "bench";
  if (FROM_FLOOR.test(n) && !/leg curl|hamstring curl|ball|inverted|sled|suspended|bodyweight|lower back curl/.test(n)) {
    return "floor";
  }
  return "peg";
}

/* The name itself says what you load. */
const NAMES_ITS_BAR = /barbell|\bbar\b|t-bar|\bez\b|deadlift|\brdl\b|landmine|rack pull|trap bar/;
const SAYS_MACHINE = /machine|hammer strength|leverage|iso[- ]?lateral|plate[- ]loaded|selectori[sz]ed/;
const FREE_WEIGHT = new Set([
  "floor", "rack", "bench", "incline", "decline", "stand", "db", "belt", "kettlebell", "ezbar", "preacher", "hipthrust", "trapbar", "landmine",
  "safetybar", "farmers", "dips", "mat", "flatbench", "band", "straps", "exball", "abwheel",
]);

/**
 * The gear for one of your own exercises. `like` is the known lift its name is
 * most like, or null when nothing is close. A name that says its gear wins; a
 * bare "row" or "curl" is only a guess, so there the known lift decides.
 */
export function customGearFor({ name, like }) {
  const n = String(name ?? "").toLowerCase();
  const said = gearFor(n);
  if (said !== "peg" && (said !== "floor" || NAMES_ITS_BAR.test(n))) return said;
  const guess = like ? gearFor(like) : said;
  return SAYS_MACHINE.test(n) && FREE_WEIGHT.has(guess) ? "peg" : guess;
}
