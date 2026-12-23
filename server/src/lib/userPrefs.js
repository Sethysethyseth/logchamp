/** The unit and time zone someone logs in. The app reports both by itself. */

const prismaDefault = require("./prisma");
const { isTimeZone } = require("./localTime");

const UNITS = ["lb", "kg"];

async function loadPrefs(userId, { prisma = prismaDefault } = {}) {
  const row = await prisma.userPrefs.findUnique({ where: { userId } });
  return { weightUnit: row?.weightUnit ?? null, timeZone: row?.timeZone ?? null };
}

/** Only the fields present in `patch` change. */
async function savePrefs(userId, patch, { prisma = prismaDefault } = {}) {
  const data = {};
  if (patch?.weightUnit !== undefined) {
    if (!UNITS.includes(patch.weightUnit)) return { error: 'weightUnit must be "lb" or "kg"' };
    data.weightUnit = patch.weightUnit;
  }
  if (patch?.timeZone !== undefined) {
    if (!isTimeZone(patch.timeZone)) return { error: "timeZone must be a time zone name" };
    data.timeZone = patch.timeZone;
  }
  if (Object.keys(data).length === 0) return { error: "weightUnit or timeZone is required" };
  const row = await prisma.userPrefs.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
  return { prefs: { weightUnit: row.weightUnit, timeZone: row.timeZone } };
}

module.exports = { loadPrefs, savePrefs };
