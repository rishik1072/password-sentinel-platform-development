import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import crypto from "node:crypto";
import { getDb } from "@/db";
import { users, refreshTokens } from "@/db/schema";
import { verifyRefreshToken, signAccessToken, signRefreshToken, REFRESH_TOKEN_TTL_SECONDS } from "@/lib/auth/jwt";
import { hashToken } from "@/lib/auth/password";
import { ACCESS_COOKIE, REFRESH_COOKIE, cookieOptions } from "@/lib/auth/session";
import { jsonError, handleApiError } from "@/lib/api-utils";
import { authUnavailableResponse, verifyAuthDatabase } from "@/lib/auth/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!(await verifyAuthDatabase())) {
      return authUnavailableResponse();
    }

    const cookieHeader = req.headers.get("cookie") ?? "";
    const match = cookieHeader.match(new RegExp(`${REFRESH_COOKIE}=([^;]+)`));
    const token = match?.[1];
    if (!token) return jsonError("Missing refresh token", 401);

    const payload = verifyRefreshToken(token);
    if (!payload) return jsonError("Invalid or expired refresh token", 401);

    const [record] = await getDb()
      .select()
      .from(refreshTokens)
      .where(and(eq(refreshTokens.id, payload.jti), eq(refreshTokens.userId, payload.sub)))
      .limit(1);

    if (!record || record.revoked || record.tokenHash !== hashToken(token) || record.expiresAt < new Date()) {
      return jsonError("Refresh token no longer valid", 401);
    }

    const [user] = await getDb().select().from(users).where(eq(users.id, payload.sub)).limit(1);
    if (!user) return jsonError("User not found", 401);

    // Rotate refresh token (revoke old, issue new) to limit replay window.
    await getDb().update(refreshTokens).set({ revoked: true }).where(eq(refreshTokens.id, record.id));
    const newJti = crypto.randomUUID();
    const newRefreshToken = signRefreshToken({ sub: user.id, jti: newJti });
    await getDb().insert(refreshTokens).values({
      id: newJti,
      userId: user.id,
      tokenHash: hashToken(newRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, name: user.name, role: user.role });

    const res = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    res.cookies.set(ACCESS_COOKIE, accessToken, { ...cookieOptions, maxAge: 15 * 60 });
    res.cookies.set(REFRESH_COOKIE, newRefreshToken, { ...cookieOptions, maxAge: REFRESH_TOKEN_TTL_SECONDS });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
