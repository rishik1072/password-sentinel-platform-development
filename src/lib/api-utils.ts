import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DatabaseNotConfiguredError } from "@/lib/env";
import { FEATURE_UNAVAILABLE_CODE, FEATURE_UNAVAILABLE_MESSAGE } from "@/lib/auth/messages";

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export async function handleApiError(err: unknown) {
  if (err instanceof DatabaseNotConfiguredError) {
    console.error("[database]", err.message);
    return jsonError(FEATURE_UNAVAILABLE_MESSAGE, 503, { code: FEATURE_UNAVAILABLE_CODE });
  }
  if (err instanceof ZodError) {
    return jsonError("Validation failed", 422, { issues: err.issues });
  }
  const status = typeof err === "object" && err && "status" in err ? Number((err as { status: unknown }).status) : 500;
  if (status === 401) return jsonError("Authentication required", 401);
  const message = err instanceof Error ? err.message : "Unexpected server error";
  console.error(err);
  return jsonError(status === 500 ? "Internal server error" : message, status || 500);
}

/** Very small in-memory sliding-window rate limiter (per-process). Good enough for a demo/single instance deployment. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() ?? "local";
}
