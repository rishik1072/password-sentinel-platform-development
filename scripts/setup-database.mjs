#!/usr/bin/env node
/**
 * Applies the Drizzle schema to Supabase PostgreSQL using DATABASE_URL from .env.local.
 * Usage: npm run db:setup
 */
import { config } from "dotenv";
import { execSync } from "node:child_process";

config({ path: ".env.local" });
config({ path: ".env" });

if (!process.env.DATABASE_URL?.trim()) {
  console.error(
    "DATABASE_URL is missing. Add your Supabase connection string to .env.local\n" +
      "Supabase → Project Settings → Database → Connection string → URI",
  );
  process.exit(1);
}

console.log("Pushing schema to PostgreSQL (Supabase)…");
execSync("npx drizzle-kit push", { stdio: "inherit", env: process.env });
console.log("Schema push complete.");
