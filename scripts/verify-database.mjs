#!/usr/bin/env node
/**
 * Verifies DATABASE_URL connects to PostgreSQL and required tables exist.
 * Usage: npm run db:verify
 */
import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local" });
config({ path: ".env" });

const DATABASE_URL_KEYS = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL_NON_POOLING",
];

function resolveDatabaseUrl() {
  for (const key of DATABASE_URL_KEYS) {
    const value = process.env[key]?.trim();
    if (value) return { url: value, source: key };
  }
  return null;
}

const resolved = resolveDatabaseUrl();
if (!resolved) {
  console.error("No database URL found. Set DATABASE_URL (or POSTGRES_URL) in .env.local");
  process.exit(1);
}

const { url, source } = resolved;
console.log(`Using ${source}`);

const isSupabase = url.includes("supabase.co") || url.includes("supabase.com");
const normalizedUrl = isSupabase ? url.replace(/([?&])sslmode=[^&]*&?/g, "$1").replace(/\?$/, "") : url;

const pool = new pg.Pool({
  connectionString: normalizedUrl,
  max: 1,
  connectionTimeoutMillis: 15_000,
  ...(isSupabase || url.includes("sslmode=require") ? { ssl: { rejectUnauthorized: false } } : {}),
});

const REQUIRED_TABLES = ["users", "refresh_tokens", "vault_folders", "vault_items", "activity_events"];

try {
  const ping = await pool.query("select 1 as ok");
  console.log("PostgreSQL connection OK:", ping.rows[0]);

  const tables = await pool.query(
    `select table_name from information_schema.tables
     where table_schema = 'public' and table_name = any($1::text[])`,
    [REQUIRED_TABLES],
  );
  const found = new Set(tables.rows.map((row) => row.table_name));
  const missing = REQUIRED_TABLES.filter((name) => !found.has(name));

  if (missing.length > 0) {
    console.error("Missing tables:", missing.join(", "));
    console.error("Run: npm run db:setup");
    process.exit(1);
  }

  console.log("Required tables present:", REQUIRED_TABLES.join(", "));
  await pool.end();
} catch (err) {
  console.error("PostgreSQL verification failed:", err instanceof Error ? err.message : err);
  await pool.end().catch(() => undefined);
  process.exit(1);
}
