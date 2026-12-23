const { isTimeZone, localDay, parseInZone } = require("../../src/lib/localTime");

const NY = "America/New_York";
const at = (text, tz, opts) => parseInZone(text, tz, opts)?.toISOString() ?? null;

test("a day is that whole day where the person lives", () => {
  expect(at("2026-12-22", NY)).toBe("2026-12-22T05:00:00.000Z");
  expect(at("2026-12-22", NY, { endOfDay: true })).toBe("2026-12-23T04:59:59.999Z");
  // 9pm on Dec 22 in New York: the workout that used to be left out.
  const late = new Date("2026-12-23T02:00:00.000Z");
  expect(late <= parseInZone("2026-12-22", NY, { endOfDay: true })).toBe(true);
  expect(localDay(late, NY)).toBe("2026-12-22");
  expect(localDay(late, "UTC")).toBe("2026-12-23");
  expect(at("2026-12-22", "Pacific/Auckland")).toBe("2026-12-21T11:00:00.000Z");
  expect(at("2026-12-22", "Asia/Kolkata")).toBe("2026-12-21T18:30:00.000Z");
});

test("days around a clock change are 23 and 25 hours long", () => {
  const hours = (day) => (parseInZone(day, NY, { endOfDay: true }) - parseInZone(day, NY) + 1) / 3600e3;
  expect([hours("2026-03-08"), hours("2026-11-01"), hours("2026-06-01")]).toEqual([23, 25, 24]);
  // Midnight itself does not exist on this day in Chile.
  expect(localDay(parseInZone("2026-09-06", "America/Santiago"), "America/Santiago")).toBe("2026-09-06");
});

test("a time without an offset is their clock; one with an offset is exact", () => {
  expect(at("2026-12-22T18:30", NY)).toBe("2026-12-22T23:30:00.000Z");
  expect(at("2026-12-22T18:30:00Z", NY)).toBe("2026-12-22T18:30:00.000Z");
  expect(at("2026-12-22T18:30:00+01:00", NY)).toBe("2026-12-22T17:30:00.000Z");
});

test("nonsense is refused", () => {
  for (const bad of ["2026-02-31", "2026-13-01", "2026-12-22T25:00", "yesterday", ""]) expect(at(bad, NY)).toBeNull();
  expect(isTimeZone(NY)).toBe(true);
  for (const bad of ["Mars/Base", "", null, 5, "x".repeat(100)]) expect(isTimeZone(bad)).toBe(false);
});
