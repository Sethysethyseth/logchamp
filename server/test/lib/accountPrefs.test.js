const fs = require("fs");
const path = require("path");
const { savePrefs, loadPrefs } = require("../../src/lib/userPrefs");

/* An ES module: dropping its imports and `export` is enough to run the pure part here. */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/accountPrefs.js"), "utf8");
const { reconcilePrefs } = new Function(
  `${src.replace(/^import .*$/gm, "").replace(/^export /gm, "")}\nreturn { reconcilePrefs };`
)();

const NY = "America/New_York";
const run = (more) =>
  reconcilePrefs({ account: { weightUnit: null, timeZone: NY }, chosen: null, pending: false, timeZone: NY, ...more });

describe("device and account agree on the unit", () => {
  test("never picked: nothing is claimed", () => {
    expect(run()).toEqual({ patch: {}, adopt: null });
  });
  test("picked here before the account knew: sent", () => {
    expect(run({ chosen: "lbs" })).toEqual({ patch: { weightUnit: "lb" }, adopt: null });
  });
  test("picked on another device: taken over here", () => {
    const account = { weightUnit: "kg", timeZone: NY };
    expect(run({ account })).toEqual({ patch: {}, adopt: "kg" });
    expect(run({ account, chosen: "lbs" })).toEqual({ patch: {}, adopt: "kg" });
    expect(run({ account, chosen: "kg" })).toEqual({ patch: {}, adopt: null });
  });
  test("picked here while offline: the account does not put the old one back", () => {
    const account = { weightUnit: "kg", timeZone: NY };
    expect(run({ account, chosen: "lbs", pending: true })).toEqual({ patch: { weightUnit: "lb" }, adopt: null });
  });
  test("the time zone follows the device", () => {
    expect(run({ timeZone: "Europe/Paris" }).patch).toEqual({ timeZone: "Europe/Paris" });
    expect(run({ timeZone: undefined }).patch).toEqual({});
  });
});

describe("server side", () => {
  const db = () => {
    const rows = {};
    return {
      userPrefs: {
        findUnique: async ({ where }) => rows[where.userId] ?? null,
        upsert: async ({ where, create, update }) =>
          (rows[where.userId] = rows[where.userId] ? { ...rows[where.userId], ...update } : { weightUnit: null, timeZone: null, ...create }),
      },
    };
  };
  test("saves only what was sent, per user", async () => {
    const prisma = db();
    await savePrefs("me", { weightUnit: "kg", userId: "other" }, { prisma });
    await savePrefs("me", { timeZone: NY }, { prisma });
    expect(await loadPrefs("me", { prisma })).toEqual({ weightUnit: "kg", timeZone: NY });
    expect(await loadPrefs("other", { prisma })).toEqual({ weightUnit: null, timeZone: null });
  });
  test.each([[{ weightUnit: "stone" }], [{ weightUnit: null }], [{ timeZone: "Mars/Base" }], [{}], [undefined]])("refuses %j", async (patch) => {
    expect((await savePrefs("me", patch, { prisma: db() })).error).toBeTruthy();
  });
});
