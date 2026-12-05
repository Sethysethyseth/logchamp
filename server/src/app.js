const express = require("express");
const session = require("express-session");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");
const pg = require("pg");
const PgSession = require("connect-pg-simple")(session);
const routes = require("./routes");
const attachAuthUser = require("./middleware/attachAuthUser");
const connectorAuth = require("./middleware/connectorAuth");
const { handleMcpRequest } = require("./ai/mcpServer");
const {
  ipRateLimitKey,
  connectorRateLimitKey,
  aiRateLimitKey,
} = require("./ai/rateLimitKeys");
const errorHandler = require("./middleware/errorHandler");

const app = express();

const isProduction = process.env.NODE_ENV === "production";

/** Connector surface rate limit - generous for normal assistant use. */
const CONNECTOR_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const CONNECTOR_RATE_LIMIT_MAX = 300;

// Pre-auth ceiling for /mcp, per IP, counting FAILED requests only. This number
// is a deliberate scale-dependent choice, not a security threshold: it is a
// flood ceiling against a misbehaving client retrying a rejected token in a
// loop. It is NOT a credential-guessing defence (guessing a JWT signature is
// infeasible, so that is not the threat) and NOT a usage budget - the budget is
// CONNECTOR_RATE_LIMIT_MAX, keyed per identity behind connectorAuth. A 401 is a
// normal part of an OAuth expiry cycle, so revisit this if the connector ever
// has many concurrent users behind one egress IP.
const CONNECTOR_AUTH_FAILURE_WINDOW_MS = 15 * 60 * 1000;
const CONNECTOR_AUTH_FAILURE_MAX = 600;

/**
 * Password guessing on the sign-in surface. Counts FAILED attempts only
 * (a 4xx), per IP, so a normal sign-in never spends budget. Off in the test
 * env so the integration suite can log in freely.
 */
const AUTH_FAILURE_WINDOW_MS = 15 * 60 * 1000;
const AUTH_FAILURE_MAX = 20;

/** In-app coach budget: each call is a paid model completion. */
const COACH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const COACH_RATE_LIMIT_MAX = 40;

if (isProduction && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is required in production");
}

// Render terminates TLS at the proxy/load balancer. This is required so:
// - req.secure is correct
// - secure cookies are allowed to be set
if (isProduction) {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");

// Baseline security headers. The API only ever answers JSON, so it never
// needs to be framed, sniffed or to run script: lock all of that down.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; frame-ancestors 'none'"
  );
  if (isProduction) {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }
  next();
});

app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url}`);
  next();
});

function normalizeOrigin(origin) {
  if (!origin) return origin;
  return origin.endsWith("/") ? origin.slice(0, -1) : origin;
}

/** Comma-separated env values for production (and any other explicit) frontend origins. */
function originsFromEnv(value) {
  if (!value || typeof value !== "string") return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map(normalizeOrigin);
}

// Vercel preview deploys of OUR project only. The team-scoped suffix matters:
// a bare "workout-*.vercel.app" check let anyone name their own Vercel project
// "workout-whatever" and get credentialed CORS against this API. Only our team
// can mint hosts ending in "-sethysethyseths-projects.vercel.app".
const VERCEL_PREVIEW_PREFIX = "workout-db-";
const VERCEL_PREVIEW_TEAM_SUFFIX = "-sethysethyseths-projects.vercel.app";

function isAllowedVercelPreviewOrigin(origin) {
  try {
    const u = new URL(normalizeOrigin(origin));
    return (
      u.protocol === "https:" &&
      !u.port &&
      u.hostname.startsWith(VERCEL_PREVIEW_PREFIX) &&
      u.hostname.endsWith(VERCEL_PREVIEW_TEAM_SUFFIX)
    );
  } catch {
    return false;
  }
}

const allowedOrigins = [
  ...originsFromEnv(process.env.CLIENT_ORIGIN),
  ...originsFromEnv(process.env.CLIENT_ORIGIN_MOBILE),
  // Production frontend, pinned so it never depends on the preview rule below.
  "https://workout-db-psi.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

function isConnectorCorsPath(path) {
  return (
    path.startsWith("/.well-known/") ||
    path === "/mcp" ||
    path.startsWith("/mcp/")
  );
}

// Narrow CORS for the Bearer-protected connector surface only. Any origin,
// no credentials (wildcard + credentials is a cross-origin data leak).
app.use((req, res, next) => {
  if (!isConnectorCorsPath(req.path)) return next();
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type, Accept, MCP-Protocol-Version"
  );
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  return next();
});

// Existing app CORS (cookie-authenticated surface). Options object is
// unchanged; wrapper skips the connector paths so arbitrary MCP client
// origins are not rejected by the allowlist after connector CORS runs.
const appCors = cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(normalizeOrigin(origin)))
      return callback(null, true);
    if (isAllowedVercelPreviewOrigin(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
});

app.use((req, res, next) => {
  if (isConnectorCorsPath(req.path)) return next();
  return appCors(req, res, next);
});

// Import paths accept up to 2 MB (Strong history exports); registered before
// the global parser so the large body is parsed once and the global skip runs.
app.use("/block-templates/import", express.json({ limit: "2mb" }));
// Coach import-map / import-fix accept up to 1,000,000 characters. Same
// early 2 MB parser so a large paste is not rejected by the 100 kB default.
app.use("/coach", express.json({ limit: "2mb" }));
app.use(express.json());

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is required — server cannot start without a persistent session store."
  );
}

const sessionStore = process.env.DATABASE_URL
  ? new PgSession({
      pool: new pg.Pool({
        connectionString: process.env.DATABASE_URL,
        // Verify the database's certificate (Neon serves a publicly trusted
        // one). rejectUnauthorized:false accepted any cert - a MITM on the
        // path to the DB could read every session.
        ...(isProduction
          ? { ssl: { rejectUnauthorized: true } }
          : undefined),
      }),
      // Avoid creating a separate migrations system for sessions; pg-simple will
      // auto-create the table when needed.
      createTableIfMissing: true,
    })
  : undefined;

app.use(
  session({
    name: "workoutdb.sid",
    secret: process.env.SESSION_SECRET,
    ...(isProduction ? { proxy: true } : undefined),
    resave: false,
    saveUninitialized: false,
    ...(sessionStore ? { store: sessionStore } : undefined),
    cookie: {
      httpOnly: true,
      secure: isProduction,
      // Cross-site cookie required for Vercel (frontend) -> Render (API) over HTTPS.
      sameSite: isProduction ? "none" : "lax",
      partitioned: isProduction ? true : undefined,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  })
);

// Attach req.authUserId from Bearer token (or session fallback).
app.use(attachAuthUser);

// Runs before connectorAuth, where no connector identity exists yet, so it can
// only key by IP. skipSuccessfulRequests keeps that tolerable: legitimate
// connector traffic returns 200 and consumes nothing here, so Anthropic's shared
// egress IPs do not land every user in one bucket.
const connectorAuthFailureRateLimit = rateLimit({
  windowMs: CONNECTOR_AUTH_FAILURE_WINDOW_MS,
  limit: CONNECTOR_AUTH_FAILURE_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: ipRateLimitKey,
});

// The real connector budget. Mounted after connectorAuth so req.connectorUserId
// is populated when the key is derived.
const connectorRateLimit = rateLimit({
  windowMs: CONNECTOR_RATE_LIMIT_WINDOW_MS,
  limit: CONNECTOR_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: connectorRateLimitKey,
});

// Separate instance, so a connector flood cannot consume the /ai allowance.
const aiRateLimit = rateLimit({
  windowMs: CONNECTOR_RATE_LIMIT_WINDOW_MS,
  limit: CONNECTOR_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: aiRateLimitKey,
});

// The in-app coach spends real model tokens per call, so its budget is far
// tighter than the read-only surfaces above. Keyed by the signed-in identity
// (attachAuthUser has run), never shared with /ai or /mcp.
const coachRateLimit = rateLimit({
  windowMs: COACH_RATE_LIMIT_WINDOW_MS,
  limit: COACH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: aiRateLimitKey,
  message: {
    error: "rate_limited",
    message: "The coach is taking a breather. Try again in a few minutes.",
  },
});

const authFailureRateLimit = rateLimit({
  windowMs: AUTH_FAILURE_WINDOW_MS,
  limit: AUTH_FAILURE_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  skip: () => process.env.NODE_ENV === "test",
  keyGenerator: ipRateLimitKey,
  message: {
    error: "Too many attempts. Try again in a few minutes.",
  },
});

app.use("/auth/login", authFailureRateLimit);
app.use("/auth/register", authFailureRateLimit);
app.use("/auth/password", authFailureRateLimit);
app.use("/mcp", connectorAuthFailureRateLimit);
app.use("/ai", aiRateLimit);
app.use("/coach", coachRateLimit);

// MCP Streamable HTTP (2025-11-25): POST messages + GET SSE channel.
// connectorAuth sets req.connectorUserId; a fresh server is built per request.
app.all("/mcp", connectorAuth, connectorRateLimit, handleMcpRequest);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/", routes);

app.use(errorHandler);

module.exports = app;
