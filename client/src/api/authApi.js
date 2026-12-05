import { http } from "./http.js";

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

/** Wakes the API and its database (cold prod). Never throws. */
export async function warm() {
  try {
    await http("/health/db", { credentials: "omit" });
  } catch {
    /* a failed warm-up only means the next request pays the wake */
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
