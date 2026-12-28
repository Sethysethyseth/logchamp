/* High cable, two ideas. NOT in the app. Same rules as gearMore.js. */
import { ball, box, cyl, post, pulled, stackFrame } from "/home/user/logchamp/.claude/worktrees/agent-af510f934cc59dd45/client/src/components/arena/room/gearParts.js";
const both = (f) => [-1, 1].flatMap(f);
export const GEAR = {
  /* A: a tall tower with a standing plate; the rope hangs from a short arm and spreads as it is pushed down */
  "hicable-a": (w, unit, t, a) => {
    const pull = pulled(t, a); const y = 62 - pull * 17; const wide = 4.5 + pull * 6.5; const z = 15;
    return [
      ...stackFrame(-20, 92, w, unit, pull * 17), box(-13, 0, -18, 13, 2, 28, "vinyl"), box(-1.5, 89, -20, 1.5, 92, 13, "paint"), cyl([0, 76, -19], [0, 90, -4], 1.2, "paint"),
      cyl([0, 51 + pull * 17, -20], [0, 90, -20], 0.4, "steel"), cyl([-1, 86, z - 4], [1, 86, z - 4], 4, "steel", { plate: "0" }), box(-1.9, 86, z - 5.4, 1.9, 90, z - 2.6, "paint"),
      cyl([0, 86, z], [0, y, z], 0.55, "steel"), ball([0, y, z], 2, "steel"),
      ...both((s) => [cyl([0, y, z], [s * wide, y - 15, z], 1.5, "vinyl"), ball([s * wide, y - 15, z], 2.8, "steel")]),
    ];
  },
  /* B: a low stack and a crane neck over it; the cable runs out at a slant to a short bar */
  "hicable-b": (w, unit, t, a) => {
    const pull = pulled(t, a); const y = 53 - pull * 17; const z = 16 - pull * 3;
    return [
      ...stackFrame(-24, 60 + 14, w, unit, pull * 16), box(-1.5, 0, -24, 1.5, 2.5, 22, "paint"), box(-13, 0, 19, 13, 2.5, 22, "paint"),
      cyl([0, 73, -24], [0, 88, -18], 2, "paint"), cyl([0, 88, -18], [0, 92, -6], 2, "paint"), ball([0, 88, -18], 2, "paint"), ball([0, 92, -6], 2, "paint"),
      box(-2.4, 86, -8, 2.4, 92, -4, "paint"), cyl([-1.2, 85, -6], [1.2, 85, -6], 5.4, "steel", { plate: "0" }), cyl([0, 51 + pull * 16, -24], [0, 73, -24], 0.4, "steel"),
      cyl([0, 87, -1], [0, y + 3, z - 0.6], 0.55, "steel"), cyl([0, y + 3, z - 0.6], [0, y, z], 1, "steel"),
      cyl([-14, y, z], [14, y, z], 1.2, "steel", { knurl: 1 }), ...both((s) => cyl([s * 6, y, z], [s * 13, y, z], 1.8, "vinyl")), cyl([-1.8, y, z], [1.8, y, z], 2, "paint"),
    ];
  },
};
export const CAMS = {
  "hicable-a": { yaw: -40, pitch: 9, d: 270, at: [0, 45, 2], f: 3.55 },
  "hicable-b": { yaw: -58, pitch: 9, d: 270, at: [0, 45, -3], f: 3.5 },
};
