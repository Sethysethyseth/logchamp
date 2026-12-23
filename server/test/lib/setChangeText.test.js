const fs = require("fs");
const path = require("path");

const { setChangeLine } = new Function(
  fs.readFileSync(path.join(__dirname, "../../../client/src/lib/setChangeText.js"), "utf8").replace(/^export /gm, "") +
    "\nreturn { setChangeLine };"
)();

test("a fix reads as the whole set before and after", () => {
  const change = { exercise: "Leg Extensions", label: "Set 2 left", was: { weight: 160, reps: 66, rir: 2, rpe: null }, after: { reps: 6 } };
  expect(setChangeLine(change, "lbs")).toBe("Leg Extensions, set 2 left: 160 lbs × 66, 2 RIR → 160 lbs × 6, 2 RIR");
  expect(setChangeLine({ ...change, exercise: null, after: { weight: null } }, "kg")).toBe("Lift, set 2 left: 160 kg × 66, 2 RIR → No weight × 66, 2 RIR");
});
