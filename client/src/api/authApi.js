import { ApiError, http } from "./http.js";

export function register({ email, password, username }) {
  return http("/auth/register", {
    method: "POST",
    body: { email, password, username },
  });
}

export function login({ login, password }) {
  return http("/auth/login", { method: "POST", body: { login, password } });
}

export function setUsername({ username }) {
  return http("/auth/username", { method: "POST", body: { username } });
}

export async function logout() {
  await http("/auth/logout", { method: "POST", credentials: "include" });
}

export function me() {
  return http("/auth/me");
}

const WARM_RETRY_MS = 1500;

/**
 * Wakes the API and its database (cold prod) and resolves once both answer.
 * A waking server refuses or 503s the first pings, so those are retried until
 * `signal` aborts; a device with no network is not waited on. Never throws.
 */
export async function warm({ signal } = {}) {
  while (!signal?.aborted) {
    try {
      await http("/health/db", { credentials: "omit", signal });
      return;
    } catch (err) {
      if (err instanceof ApiError && err.status < 500) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    }
    await new Promise((resolve) => setTimeout(resolve, WARM_RETRY_MS));
  }
}

/**
 * A password change signs out every other device and returns a fresh token
 * for this one - store it, or this device's next request reads as signed out.
 */
export async function changePassword({ currentPassword, newPassword }) {
  const data = await http("/auth/password", {
    method: "PATCH",
    body: { currentPassword, newPassword },
  });
  if (data && typeof data.token === "string" && data.token) {
    try {
      window.localStorage.setItem("authToken", data.token);
    } catch {
      // storage blocked (private mode) - the fresh session cookie still works
    }
  }
  return data;
}
