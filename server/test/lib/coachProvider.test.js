const {
  completeAnthropic,
  mapProviderStatus,
  CoachProviderError,
} = require("../../src/coach/provider");

describe("completeAnthropic errors", () => {
  test("a non-2xx response throws a coded CoachProviderError", async () => {
    const fetchImpl = async () => ({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: { type: "authentication_error", message: "invalid x-api-key" } }),
    });
    const call = completeAnthropic({
      apiKey: "bad",
      model: "m",
      system: [],
      messages: [],
      maxTokens: 10,
      fetchImpl,
    });
    await expect(call).rejects.toMatchObject({
      name: "CoachProviderError",
      code: "invalid_key",
      status: 401,
      message: "invalid x-api-key",
    });
  });

  test("status codes map to stable client-facing reasons", () => {
    expect(mapProviderStatus(429)).toBe("rate_limited");
    expect(mapProviderStatus(529)).toBe("overloaded");
    expect(mapProviderStatus(404)).toBe("unknown_model");
    expect(mapProviderStatus(503)).toBe("provider_error");
    expect(new CoachProviderError("x", "y").name).toBe("CoachProviderError");
  });
});
