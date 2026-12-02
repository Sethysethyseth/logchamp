jest.mock("../../src/lib/prisma", () => ({
  user: { findUnique: jest.fn() },
}));

const jwt = require("jsonwebtoken");
const prisma = require("../../src/lib/prisma");
const {
  signAuthToken,
  verifyAuthToken,
  passwordVersion,
} = require("../../src/lib/jwt");
const attachAuthUser = require("../../src/middleware/attachAuthUser");

const HASH_A = "$2b$10$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const HASH_B = "$2b$10$bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

function run(req) {
  return new Promise((resolve, reject) => {
    attachAuthUser(req, {}, (err) => (err ? reject(err) : resolve(req)));
  });
}

function bearer(token, session) {
  return { headers: { authorization: `Bearer ${token}` }, session };
}

beforeEach(() => {
  prisma.user.findUnique.mockReset();
});

describe("passwordVersion", () => {
  test("stable per hash, differs across hashes, null for nothing", () => {
    expect(passwordVersion(HASH_A)).toBe(passwordVersion(HASH_A));
    expect(passwordVersion(HASH_A)).not.toBe(passwordVersion(HASH_B));
    expect(passwordVersion(HASH_A)).toMatch(/^[0-9a-f]{16}$/);
    expect(passwordVersion(null)).toBeNull();
  });
});

describe("auth tokens", () => {
  test("carry the password version", () => {
    const t = signAuthToken({ userId: "u1", passwordHash: HASH_A });
    expect(verifyAuthToken(t)).toEqual({
      userId: "u1",
      pv: passwordVersion(HASH_A),
    });
  });

  test("reject a token signed with another algorithm", () => {
    const t = jwt.sign({ sub: "u1" }, "dev-insecure-jwt-secret", {
      algorithm: "HS512",
    });
    expect(() => verifyAuthToken(t)).toThrow();
  });
});

describe("attachAuthUser", () => {
  test("accepts a token whose password version still matches", async () => {
    prisma.user.findUnique.mockResolvedValue({ passwordHash: HASH_A });
    const t = signAuthToken({ userId: "u1", passwordHash: HASH_A });
    const req = await run(bearer(t));
    expect(req.authUserId).toBe("u1");
  });

  test("rejects a token issued before a password change", async () => {
    prisma.user.findUnique.mockResolvedValue({ passwordHash: HASH_B });
    const t = signAuthToken({ userId: "u1", passwordHash: HASH_A });
    const req = await run(bearer(t));
    expect(req.authUserId).toBeUndefined();
  });

  test("rejects a token for a user that no longer exists", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    const t = signAuthToken({ userId: "u1", passwordHash: HASH_A });
    const req = await run(bearer(t));
    expect(req.authUserId).toBeUndefined();
  });

  test("accepts a legacy token (no version) without a lookup", async () => {
    const t = jwt.sign({ sub: "u1" }, "dev-insecure-jwt-secret", {
      expiresIn: "30d",
    });
    const req = await run(bearer(t));
    expect(req.authUserId).toBe("u1");
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  test("rejects a session from before a password change", async () => {
    prisma.user.findUnique.mockResolvedValue({ passwordHash: HASH_B });
    const req = await run({
      headers: {},
      session: { userId: "u1", pv: passwordVersion(HASH_A) },
    });
    expect(req.authUserId).toBeUndefined();
  });

  test("a stale token does not hide a valid session", async () => {
    prisma.user.findUnique.mockResolvedValue({ passwordHash: HASH_B });
    const stale = signAuthToken({ userId: "u1", passwordHash: HASH_A });
    const req = await run(
      bearer(stale, { userId: "u1", pv: passwordVersion(HASH_B) })
    );
    expect(req.authUserId).toBe("u1");
  });

  test("a garbage token falls back to the session", async () => {
    const req = await run(bearer("nope", { userId: "u2" }));
    expect(req.authUserId).toBe("u2");
  });

  test("no credentials -> unauthenticated, no lookup", async () => {
    const req = await run({ headers: {} });
    expect(req.authUserId).toBeUndefined();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});
