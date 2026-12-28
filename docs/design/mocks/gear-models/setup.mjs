/* Makes gear.gen.mjs: the app's own gear.js, unchanged, with its private helpers exported so the prototypes can use them. */
import { readFileSync, writeFileSync } from "fs";
const R = "/home/user/logchamp/client/src/components/arena/room/";
const src = readFileSync(R + "gear.js", "utf8").replace(/from "\.\//g, `from "${R}`);
writeFileSync(new URL("./gear.gen.mjs", import.meta.url), src + `
export { GEAR, ICON_CAMS, along, drop, clamp01, pulled, racked, swing, sled, shift, plateSizes, sidePlates, widthOf, barbell, pegs, stack, stackFrame, pad, pressMachine, rails, inPounds, PR, PT };
`);
