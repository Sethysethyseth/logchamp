const {
  parseBlockCandidate,
  validateDraftCandidate,
  blockErrorForStopReason,
  buildBlockDraftSystemPrompt,
  BLOCK_FORMAT_JSON_SCHEMA,
  OFF_TOPIC_BLOCK_NAME,
} = require("../../src/coach/importFix");
const { mockBlockDraftFor } = require("../../src/coach/mockProvider");
const { extractFirstJsonText } = require("../../src/coach/cursorProvider");
const { validateBlockDraft } = require("../../src/blocks/blockFormat");

function validBlock(unit = "lb") {
  return {
    format: "logchamp.block",
    version: 1,
    name: "Test Upper",
    unit,
    effort: "rpe",
    weeks: [
      {
        days: [
          {
            name: "Day A",
            exercises: [
              {
                name: "Bench Press",
                sets: [{ reps: 5, weight: 185, rpe: 8 }],
              },
            ],
          },
        ],
      },
    ],
  };
}

describe("parseBlockCandidate / extractFirstJsonText - Cursor fence path", () => {
  test("extracts a fenced JSON object wrapped in prose", () => {
    const block = validBlock("lb");
    const raw = `Sure, here you go:\n\n\`\`\`json\n${JSON.stringify(block)}\n\`\`\`\n\nHope that helps!`;
    const extracted = extractFirstJsonText(raw);
    expect(extracted).toBeTruthy();
    const parsed = parseBlockCandidate(raw, { provider: "cursor" });
    expect(parsed.ok).toBe(true);
    expect(parsed.candidate.name).toBe("Test Upper");
  });
});

describe("validateDraftCandidate - reject, never repair", () => {
  test("unknown field -> block_invalid with that path", () => {
    const bad = { ...validBlock(), secretField: "nope" };
    const result = validateDraftCandidate(bad, "lb");
    expect(result.ok).toBe(false);
    expect(result.body.error).toBe("block_invalid");
    expect(result.body.errors.some((e) => e.path === "secretField")).toBe(true);
  });

  test("valid format JSON passes and returns stats", () => {
    const result = validateDraftCandidate(validBlock("kg"), "kg");
    expect(result.ok).toBe(true);
    expect(result.block.name).toBe("Test Upper");
    expect(result.stats.weeks).toBe(1);
  });
});

describe("blockErrorForStopReason", () => {
  test("max_tokens returns 422 without repair; refusal is distinct", () => {
    expect(blockErrorForStopReason("max_tokens")).toEqual({
      status: 422,
      body: {
        error: "block_truncated",
        message: "The model ran out of room.",
      },
    });
    expect(blockErrorForStopReason("refusal").body.error).toBe("block_refused");
    expect(blockErrorForStopReason("end_turn")).toBeNull();
  });
});

describe("mockBlockDraftFor", () => {
  test("mentions the mode in its name and always validates", () => {
    for (const mode of ["convert", "generate"]) {
      const draft = mockBlockDraftFor(mode, "lb");
      expect(draft.name.toLowerCase()).toContain(mode === "generate" ? "generate" : "convert");
      const validated = validateBlockDraft(draft, { targetUnit: "lb" });
      expect(validated.ok).toBe(true);
    }
  });
});

describe("palette pattern wiring is present", () => {
  test("BLOCK_FORMAT_JSON_SCHEMA is the structured-output schema", () => {
    expect(BLOCK_FORMAT_JSON_SCHEMA.properties.format.const).toBe("logchamp.block");
  });

  test("generate-mode system prompt includes the format instructions", () => {
    const prompt = buildBlockDraftSystemPrompt({
      mode: "generate",
      unit: "lb",
      trainingSummary: { workoutCount: 3 },
    });
    expect(prompt).toMatch(/LogChamp Block Format/);
    expect(prompt).toContain('"workoutCount":3');
  });

  test("generate-mode system prompt includes the training-only scope rule", () => {
    const prompt = buildBlockDraftSystemPrompt({
      mode: "generate",
      unit: "lb",
      trainingSummary: null,
    });
    expect(prompt).toMatch(/training blocks only/i);
    expect(prompt).toContain(OFF_TOPIC_BLOCK_NAME);
    expect(prompt).toMatch(/code, general math, homework, trivia/i);
  });
});
