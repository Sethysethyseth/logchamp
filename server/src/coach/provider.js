/**
 * Thin provider adapter for the coach (ai-layer.md section 5: "deliberately
 * abstracted behind a thin adapter"). Talks to the Claude Messages API over
 * plain HTTPS, mirroring how workosClient.js talks to WorkOS - no SDK
 * dependency, so gate item 5 (package.json) stays untouched. Swapping to the
 * official SDK later changes this one file.
 */

const ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

class CoachProviderError extends Error {
  constructor(code, message, { status = null } = {}) {
    super(message);
    this.name = "CoachProviderError";
    this.code = code;
    this.status = status;
  }
}

function mapProviderStatus(status) {
  if (status === 401) return "invalid_key";
  if (status === 403) return "forbidden";
  if (status === 404) return "unknown_model";
  if (status === 429) return "rate_limited";
  if (status === 529) return "overloaded";
  if (status === 400) return "bad_request";
  return "provider_error";
}

function extractProviderMessage(text) {
  try {
    const parsed = JSON.parse(text);
    const msg = parsed && parsed.error && parsed.error.message;
    return typeof msg === "string" && msg ? msg : null;
  } catch {
    return null;
  }
}

/**
 * Non-streaming single call used for small structured jobs (palette
 * generation). Returns the parsed message body.
 */
async function completeAnthropic({
  apiKey,
  model,
  system,
  messages,
  effort,
  maxTokens,
  outputFormat,
  signal,
  fetchImpl = fetch,
}) {
  const body = {
    model,
    max_tokens: maxTokens,
    system,
    messages,
  };
  const outputConfig = {};
  if (effort) outputConfig.effort = effort;
  if (outputFormat) outputConfig.format = outputFormat;
  if (Object.keys(outputConfig).length > 0) body.output_config = outputConfig;

  const res = await fetchImpl(ANTHROPIC_MESSAGES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify(body),
    signal,
  });

  const text = await res.text().catch(() => "");
  if (!res.ok) {
    throw new CoachProviderError(
      mapProviderStatus(res.status),
      extractProviderMessage(text) || `Provider responded with HTTP ${res.status}`,
      { status: res.status }
    );
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new CoachProviderError("provider_error", "Provider returned invalid JSON.");
  }
}

module.exports = {
  ANTHROPIC_MESSAGES_URL,
  ANTHROPIC_VERSION,
  CoachProviderError,
  mapProviderStatus,
  completeAnthropic,
};
