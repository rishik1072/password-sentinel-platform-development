import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb, resetDbConnection } from "@/db";
import { getDatabaseUrlSource, isDatabaseConfigured } from "@/lib/env";
import { jsonError } from "@/lib/api-utils";
import {
  AUTH_UNAVAILABLE_CODE,
  AUTH_UNAVAILABLE_MESSAGE,
  FEATURE_UNAVAILABLE_CODE,
  FEATURE_UNAVAILABLE_MESSAGE,
} from "@/lib/auth/messages";

const REQUIRED_TABLES = ["users", "refresh_tokens"] as const;

function isConnectionError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("connection") ||
    msg.includes("econnrefused") ||
    msg.includes("timeout") ||
    msg.includes("terminated") ||
    msg.includes("pool") ||
    msg.includes("ssl")
  );
}

export interface AuthStatusPayload {
  /** True when DATABASE_URL (or Vercel Postgres alias) is set — auth UI and routes are enabled. */
  available: boolean;
  configured: boolean;
  connected: boolean;
  tablesReady: boolean;
  source: string | null;
  reason?: string;
}

/** Fast check: database URL is present. Never throws or opens a connection. */
export function isAuthAvailable(): boolean {
  return isDatabaseConfigured();
}

/** Pings PostgreSQL. Resets and retries once on connection errors (serverless stale pool). */
export async function verifyDatabaseConnection(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;

  const attempt = async () => {
    await getDb().execute(sql`select 1`);
    return true;
  };

  try {
    return await attempt();
  } catch (err) {
    if (!isConnectionError(err)) {
      console.error("[database] connection verification failed:", err);
      return false;
    }
    console.warn("[database] connection failed, resetting pool and retrying once:", err);
    resetDbConnection();
    try {
      return await attempt();
    } catch (retryErr) {
      console.error("[database] connection retry failed:", retryErr);
      return false;
    }
  }
}

/** Verifies required auth tables exist in PostgreSQL. */
export async function verifyDatabaseTables(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;

  try {
    const result = await getDb().execute(sql`
      select table_name
      from information_schema.tables
      where table_schema = 'public'
        and table_name in ('users', 'refresh_tokens')
    `);
    const found = new Set(
      (result.rows as { table_name: string }[]).map((row) => row.table_name),
    );
    return REQUIRED_TABLES.every((name) => found.has(name));
  } catch (err) {
    console.error("[database] table verification failed:", err);
    return false;
  }
}

/** Full auth/database status for /api/auth/status and diagnostics. */
export async function getAuthStatus(): Promise<AuthStatusPayload> {
  const configured = isDatabaseConfigured();
  const source = getDatabaseUrlSource();

  if (!configured) {
    return {
      available: false,
      configured: false,
      connected: false,
      tablesReady: false,
      source: null,
      reason: "not_configured",
    };
  }

  const connected = await verifyDatabaseConnection();
  const tablesReady = connected ? await verifyDatabaseTables() : false;

  return {
    available: true,
    configured: true,
    connected,
    tablesReady,
    source,
    reason: !connected ? "connection_failed" : !tablesReady ? "schema_missing" : undefined,
  };
}

/** @deprecated Use isAuthAvailable() or getAuthStatus(). Kept for call-site migration. */
export async function verifyAuthDatabase(): Promise<boolean> {
  return verifyDatabaseConnection();
}

/** Response when DATABASE_URL is not configured. Never throws. */
export function authNotConfiguredResponse(): NextResponse {
  return jsonError(AUTH_UNAVAILABLE_MESSAGE, 503, { code: AUTH_UNAVAILABLE_CODE });
}

/** Early response for database-backed features when DATABASE_URL is missing. Never throws. */
export function featureUnavailableResponse(): NextResponse {
  return jsonError(FEATURE_UNAVAILABLE_MESSAGE, 503, { code: FEATURE_UNAVAILABLE_CODE });
}

/** @deprecated Use authNotConfiguredResponse() — only when DATABASE_URL is missing. */
export function authUnavailableResponse(): NextResponse {
  return authNotConfiguredResponse();
}
