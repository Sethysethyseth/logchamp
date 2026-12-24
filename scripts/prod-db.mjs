// Prod database, one migration at a time, without anyone seeing the password.
// Seth pastes the Neon connection string into any file in C:\dev\secrets; this
// finds it, refuses any host but prod, and never prints it. Only under
// "migrate prod" (AGENTS.md gate item 3), each command approved by Seth.
//
//   node scripts/prod-db.mjs check          is the string there and is it prod? (does not connect)
//   node scripts/prod-db.mjs status         which migrations prod still needs (read only)
//   node scripts/prod-db.mjs apply <name>   run one: its SQL + its history row, all or nothing
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SECRETS_DIR = "C:\\dev\\secrets";
const PROD_HOST = /^ep-solitary-sea-an56mioq(-pooler)?\.[a-z0-9.-]+\.neon\.tech$/;
const MIGRATIONS = "server/prisma/migrations";
/* On prod already, but their history rows are missing (HANDOFF, prod drift). */
const NO_ROW_BUT_THERE = new Set(["20260929120000_blocks_v2", "20261006200000_block_exercise_per_side"]);

/** The prod connection string from whatever was pasted, or a plain reason why not. */
export function findProdUrl(dir = SECRETS_DIR) {
  if (!existsSync(dir)) throw new Error(`${dir} does not exist.`);
  const urls = readdirSync(dir)
    .map((name) => path.join(dir, name))
    .filter((file) => statSync(file).isFile() && statSync(file).size < 20000)
    .flatMap((file) => readText(file).match(/postgres(?:ql)?:\/\/[^\s"'`<>]+/g) ?? [])
    .flatMap((text) => (URL.canParse(text) ? [new URL(text)] : []));
  if (urls.length === 0) throw new Error(`No connection string in ${dir} yet. Paste it into prod-db.txt and save.`);
  const prod = urls.filter((url) => PROD_HOST.test(url.hostname));
  if (prod.length === 0) throw new Error("There is a connection string, but it is not the prod database (ep-solitary-sea-an56mioq).");
  const url = prod[0];
  if (!url.password || /^\*+$/.test(decodeURIComponent(url.password))) {
    throw new Error("The password is missing or hidden. In Neon, click Show password, then copy again.");
  }
  if (prod.some((other) => other.password !== url.password || other.username !== url.username)) {
    throw new Error(`Two different prod strings in ${dir}. Keep only the newest.`);
  }
  url.hostname = url.hostname.replace("-pooler.", "."); // the direct host
  return url;
}

/* Notepad may save as UTF-16. */
function readText(file) {
  const bytes = readFileSync(file);
  return bytes.toString(bytes[0] === 0xff && bytes[1] === 0xfe ? "utf16le" : "utf8");
}

const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 });

/** From origin/dev, not the disk: Windows line endings would change the checksum. */
export function readMigration(name, ref = "origin/dev") {
  const sql = git("show", `${ref}:${MIGRATIONS}/${name}/migration.sql`);
  return { name, sql, checksum: createHash("sha256").update(sql).digest("hex") };
}

const allMigrations = (ref = "origin/dev") =>
  git("ls-tree", "-d", "--name-only", `${ref}:${MIGRATIONS}`).split("\n").filter(Boolean).sort();

/** { applied, waiting } by migration name, oldest first. */
export async function migrationStatus(client) {
  const { rows } = await client.query(
    `SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`
  );
  const done = new Set(rows.map((row) => row.migration_name));
  const names = allMigrations();
  return {
    applied: names.filter((name) => done.has(name)),
    waiting: names.filter((name) => !done.has(name) && !NO_ROW_BUT_THERE.has(name)),
  };
}

export async function applyMigration(client, name) {
  const { waiting } = await migrationStatus(client);
  if (!waiting.includes(name)) throw new Error(`${name} is not waiting. Nothing was changed.`);
  if (waiting[0] !== name) throw new Error(`${waiting[0]} comes first. Nothing was changed.`);
  const { sql, checksum } = readMigration(name);
  if (/^\s*(BEGIN|COMMIT|ROLLBACK)\b|\bCONCURRENTLY\b/im.test(sql)) {
    throw new Error("This one cannot run as a single step. Do it by hand (RUNBOOK section 3).");
  }
  await client.query("BEGIN");
  try {
    await client.query("SET LOCAL lock_timeout = '5s'; SET LOCAL statement_timeout = '60s'");
    await client.query(`LOCK TABLE "_prisma_migrations" IN SHARE ROW EXCLUSIVE MODE`);
    await client.query(sql);
    await client.query(
      `INSERT INTO "_prisma_migrations"
         (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
       VALUES (gen_random_uuid(), $1, now(), $2, NULL, NULL, now(), 1)`,
      [checksum, name]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw new Error(`${err.message} (undone, nothing was changed)`);
  }
  return checksum;
}

async function main([command, name]) {
  if (!["check", "status", "apply"].includes(command) || (command === "apply" && !name)) {
    throw new Error("Use: check | status | apply <migration name>");
  }
  const url = findProdUrl();
  console.log(`Prod string found: ${url.hostname}, role ${url.username}, password hidden.`);
  if (command === "check") return;

  git("fetch", "-q", "origin", "dev");
  const { Client } = createRequire(path.join(ROOT, "server/package.json"))("pg");
  const client = new Client({
    host: url.hostname,
    port: Number(url.port) || 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 20000,
  });
  await client.connect();
  try {
    if (command === "status") await client.query("SET default_transaction_read_only = on");
    if (command === "apply") console.log(`Applied ${name} (checksum ${(await applyMigration(client, name)).slice(0, 12)}).`);
    const { applied, waiting } = await migrationStatus(client);
    console.log(`On prod: ${applied.length}, newest ${applied.at(-1) ?? "none"}.`);
    console.log(waiting.length ? `Waiting:\n  ${waiting.join("\n  ")}` : "Nothing waiting.");
  } finally {
    await client.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((err) => {
    // Never the error object itself: only its message, with any connection string cut out.
    console.error(String(err.message).replace(/postgres(?:ql)?:\/\/\S+/g, "[hidden]"));
    process.exitCode = 1;
  });
}
