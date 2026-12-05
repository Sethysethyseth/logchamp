const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

const isProduction = process.env.NODE_ENV === "production";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (isProduction && !secret) {
    throw new Error("JWT_SECRET is required in production");
  }
  // Dev/test fallback keeps local setup simple, but production must be explicit.
  return secret || "dev-insecure-jwt-secret";
}

/**
 * Short fingerprint of the stored password hash. Carried in every new token
 * and session ("pv") so a password change - which rewrites the hash -
 * invalidates every token and session issued before it. Not secret on its
 * own: it is a digest of a bcrypt hash, never of the password.
 */
function passwordVersion(passwordHash) {
  if (typeof passwordHash !== "string" || !passwordHash) return null;
  return crypto
    .createHash("sha256")
    .update(passwordHash)
    .digest("hex")
    .slice(0, 16);
}

function signAuthToken({ userId, passwordHash }) {
  const pv = passwordVersion(passwordHash);
  return jwt.sign(
    { sub: String(userId), ...(pv ? { pv } : {}) },
    getJwtSecret(),
    { expiresIn: "30d", algorithm: "HS256" }
  );
}

/**
 * { userId, pv } for a valid token, else null (or throws on a bad signature).
 * pv is null on tokens issued before Dec 2026 - accepted until they expire.
 */
function verifyAuthToken(token) {
  const payload = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
  const sub = payload && payload.sub;
  const userId = typeof sub === "string" ? sub : null;
  if (!userId || typeof userId !== "string") {
    return null;
  }
  const pv = typeof payload.pv === "string" && payload.pv ? payload.pv : null;
  return { userId, pv };
}

module.exports = {
  signAuthToken,
  verifyAuthToken,
  passwordVersion,
};
