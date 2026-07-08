#!/usr/bin/env node
/**
 * Verifies DATABASE_URL connects to PostgreSQL. Usage: npm run db:verify
 */
import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local" });
config({ path: ".env" });

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("DATABASE_URL is not set in .env.local");
  process.exit(1);
}

const isSupabase = url.includes("supabase.co") || url.includes("supabase.com");
const normalizedUrl = isSupabase ? url.replace(/([?&])sslmode=[^&]*&?/g, "$1").replace(/\?$/, "") : url;

const pool = new pg.Pool({
  connectionString: normalizedUrl,
  max: 1,
  connectionTimeoutMillis: 15_000,
  ...(isSupabase || url.includes("sslmode=require") ? { ssl: { rejectUnauthorized: false } } : {}),
});

try {
  const result = await pool.query("select 1 as ok");
  console.log("PostgreSQL connection OK:", result.rows[0]);
  await pool.end();
} catch (err) {
  console.error("PostgreSQL connection failed:", err instanceof Error ? err.message : err);
  await pool.end().catch(() => undefined);
  process.exit(1);
}
