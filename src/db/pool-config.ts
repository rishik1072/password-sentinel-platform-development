import type { PoolConfig } from "pg";

function parseHostname(connectionString: string): string {
  try {
    return new URL(connectionString.replace(/^postgres(ql)?:/, "postgresql:")).hostname;
  } catch {
    return "";
  }
}

/** Detect Supabase-hosted PostgreSQL from the connection string hostname. */
export function isSupabaseDatabaseUrl(connectionString: string): boolean {
  const hostname = parseHostname(connectionString);
  return hostname.includes("supabase.co") || hostname.includes("supabase.com");
}

/** True when using Supabase PgBouncer transaction pooler (port 6543 / pgbouncer=true). */
export function usesSupabaseTransactionPooler(connectionString: string): boolean {
  return (
    connectionString.includes("pgbouncer=true") ||
    /:6543(\/|\?|$)/.test(connectionString)
  );
}

/**
 * Builds a `pg` Pool config tuned for Supabase PostgreSQL and Vercel serverless.
 * Reads connection details only from the provided URL — never hardcodes credentials.
 */
export function getPgPoolConfig(connectionString: string): PoolConfig {
  const isProduction = process.env.NODE_ENV === "production";
  const isSupabase = isSupabaseDatabaseUrl(connectionString);
  const usesPooler = usesSupabaseTransactionPooler(connectionString);
  const onVercel = process.env.VERCEL === "1";
  const requiresSsl =
    isSupabase ||
    connectionString.includes("sslmode=require") ||
    connectionString.includes("sslmode=verify-full") ||
    connectionString.includes("ssl=true");

  // Strip sslmode from the URL when we supply explicit SSL options — pg v8 treats
  // sslmode=require as verify-full which rejects Supabase's certificate chain.
  let normalizedUrl = connectionString;
  if (requiresSsl && isSupabase) {
    normalizedUrl = connectionString
      .replace(/([?&])sslmode=[^&]*&?/g, "$1")
      .replace(/[?&]$/, "");
  }

  return {
    connectionString: normalizedUrl,
    max: isProduction || usesPooler || onVercel ? 1 : 10,
    idleTimeoutMillis: isProduction || onVercel ? 10_000 : 20_000,
    connectionTimeoutMillis: 15_000,
    // Do not use allowExitOnIdle on serverless — it closes the pool while the
    // module-level cache still references it, causing permanent connection failures.
    ...(requiresSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}
