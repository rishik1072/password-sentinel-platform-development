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

function isPoolClosed(pool: Pool): boolean {
  return Boolean((pool as Pool & { ended?: boolean }).ended);
}

/** Clears cached pool/client so the next getDb() opens a fresh connection. */
export function resetDbConnection(): void {
  const pool = globalForDb.__psPool;
  if (pool && !isPoolClosed(pool)) {
    void pool.end().catch(() => undefined);
  }
  globalForDb.__psPool = undefined;
  globalForDb.__psDb = undefined;
}

function getPool(): Pool {
  const existing = globalForDb.__psPool;
  if (existing && isPoolClosed(existing)) {
    globalForDb.__psPool = undefined;
    globalForDb.__psDb = undefined;
  }

  if (!globalForDb.__psPool) {
    const connectionString = requireDatabaseUrl();
    globalForDb.__psPool = new Pool(getPgPoolConfig(connectionString));
  }
  return globalForDb.__psPool;
}

/** Lazily opens a PostgreSQL pool and Drizzle client. Never runs during module import. */
export function getDb(): AppDatabase {
  if (!globalForDb.__psDb || (globalForDb.__psPool && isPoolClosed(globalForDb.__psPool))) {
    globalForDb.__psDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__psDb;
}

export { schema };
