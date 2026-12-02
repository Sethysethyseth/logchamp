const prisma = require("../lib/prisma");
const { verifyAuthToken, passwordVersion } = require("../lib/jwt");

function parseBearerToken(req) {
  const raw = req.headers && req.headers.authorization;
  if (typeof raw !== "string") return null;
  const [scheme, token] = raw.split(" ");
  if (!scheme || scheme.toLowerCase() !== "bearer") return null;
  if (!token) return null;
  return token.trim();
}

/** The identity this request claims, before the password-version check. */
function claimedIdentity(req) {
  // Prefer Authorization header (reliable in iOS standalone mode).
  const token = parseBearerToken(req);
  if (token) {
    try {
      const verified = verifyAuthToken(token);
      if (verified && verified.userId) {
        return { userId: verified.userId, pv: verified.pv, via: "token" };
      }
    } catch {
      // Invalid/expired token -> fall through to the session.
    }
  }

  // Back-compat: allow existing cookie sessions to continue working.
  if (req.session && req.session.userId) {
    return {
      userId: req.session.userId,
      pv: typeof req.session.pv === "string" ? req.session.pv : null,
      via: "session",
    };
  }
  return null;
}

/**
 * True when a carried password version still matches the user's current
 * hash. A missing pv (token/session from before Dec 2026) is accepted - it
 * ages out on its own (30 days for tokens, 7 for sessions), and password
 * changes also delete the user's other stored sessions outright.
 */
async function passwordVersionStillValid(userId, pv) {
  if (!pv) return true;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  return Boolean(user) && passwordVersion(user.passwordHash) === pv;
}

module.exports = async function attachAuthUser(req, res, next) {
  try {
    const claimed = claimedIdentity(req);
    if (claimed && (await passwordVersionStillValid(claimed.userId, claimed.pv))) {
      req.authUserId = claimed.userId;
    } else if (claimed && claimed.via === "token" && req.session && req.session.userId) {
      // A stale token must not hide a still-valid cookie session.
      const pv = typeof req.session.pv === "string" ? req.session.pv : null;
      if (await passwordVersionStillValid(req.session.userId, pv)) {
        req.authUserId = req.session.userId;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
};
