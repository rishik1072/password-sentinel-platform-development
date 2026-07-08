import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load local env for CLI commands (db:push, db:generate, db:studio).
config({ path: ".env.local" });
config({ path: ".env" });

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL is required for Drizzle CLI. Add it to .env.local (Supabase → Project Settings → Database → URI).",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
});
