#!/usr/bin/env node
/**
 * Applies the Drizzle schema to Supabase PostgreSQL using DATABASE_URL from .env.local.
 * Usage: npm run db:setup
 */
import { config } from "dotenv";
import { execSync } from "node:child_process";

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
  console.error(
    "No database URL found. Add your Supabase connection string to .env.local\n" +
      "Supabase → Project Settings → Database → Connection string → URI",
  );
  process.exit(1);
}

if (!process.env.DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = resolved.url;
}

console.log(`Pushing schema to PostgreSQL using ${resolved.source}…`);
execSync("npx drizzle-kit push", { stdio: "inherit", env: process.env });
console.log("Schema push complete.");
