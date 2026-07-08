import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { requireDatabaseUrl } from "@/lib/env";
import { getPgPoolConfig } from "@/db/pool-config";
import * as schema from "@/db/schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __psPool?: Pool;
  __psDb?: AppDatabase;
};

function getPool(): Pool {
  if (!globalForDb.__psPool) {
    const connectionString = requireDatabaseUrl();
    globalForDb.__psPool = new Pool(getPgPoolConfig(connectionString));
  }
  return globalForDb.__psPool;
}

/** Lazily opens a PostgreSQL pool and Drizzle client. Never runs during module import. */
export function getDb(): AppDatabase {
  if (!globalForDb.__psDb) {
    globalForDb.__psDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__psDb;
}

export { schema };
