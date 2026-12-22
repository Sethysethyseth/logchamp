const { getCoachConfig } = require("../../src/coach/config");
const { paletteErrorForStopReason } = require("../../src/controllers/coachController");

describe("paletteErrorForStopReason - truncation is not palette_invalid", () => {
  test("max_tokens returns a distinct 422 before any JSON.parse", () => {
    expect(paletteErrorForStopReason("max_tokens")).toEqual({
      status: 422,
      body: {
        error: "palette_truncated",
        message: "The model ran out of room.",
      },
    });
  });

  test("refusal keeps the existing palette_refused shape", () => {
    expect(paletteErrorForStopReason("refusal")).toEqual({
      status: 422,
      body: { error: "palette_refused" },
    });
  });

  test("a finished turn is not an error, so JSON.parse may proceed", () => {
    expect(paletteErrorForStopReason("end_turn")).toBeNull();
    expect(paletteErrorForStopReason(null)).toBeNull();
    expect(paletteErrorForStopReason(undefined)).toBeNull();
  });

  test("the truncated code is never palette_invalid", () => {
    const err = paletteErrorForStopReason("max_tokens");
    expect(err.body.error).not.toBe("palette_invalid");
  });
});

describe("getCoachConfig token ceiling", () => {
  test("MAX_TOKENS is 8000 so adaptive thinking shares the budget with the answer", () => {
    expect(getCoachConfig({}).maxTokens).toBe(8000);
  });
});
