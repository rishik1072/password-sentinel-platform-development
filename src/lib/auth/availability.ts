import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { isDatabaseConfigured } from "@/lib/env";
import { jsonError } from "@/lib/api-utils";
import {
  AUTH_UNAVAILABLE_CODE,
  AUTH_UNAVAILABLE_MESSAGE,
  FEATURE_UNAVAILABLE_CODE,
  FEATURE_UNAVAILABLE_MESSAGE,
} from "@/lib/auth/messages";

/** Fast check: DATABASE_URL is present. Never throws or opens a connection. */
export function isAuthAvailable(): boolean {
  return isDatabaseConfigured();
}

/** Verifies DATABASE_URL is set and PostgreSQL (Supabase) accepts a connection. */
export async function verifyAuthDatabase(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  try {
    await getDb().execute(sql`select 1`);
    return true;
  } catch (err) {
    console.error("[auth] PostgreSQL connection verification failed:", err);
    return false;
  }
}

/** Early response for auth routes when PostgreSQL is unavailable. Never throws. */
export function authUnavailableResponse(): NextResponse {
  return jsonError(AUTH_UNAVAILABLE_MESSAGE, 503, { code: AUTH_UNAVAILABLE_CODE });
}

/** Early response for database-backed features (vault, dashboard, etc.). Never throws. */
export function featureUnavailableResponse(): NextResponse {
  return jsonError(FEATURE_UNAVAILABLE_MESSAGE, 503, { code: FEATURE_UNAVAILABLE_CODE });
}
