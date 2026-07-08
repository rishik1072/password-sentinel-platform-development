import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import { getDb } from "@/db";
import { users, refreshTokens, activityEvents } from "@/db/schema";
import { loginSchema } from "@/lib/validation/auth";
import { verifyPassword, hashToken } from "@/lib/auth/password";
import { signAccessToken, signRefreshToken, REFRESH_TOKEN_TTL_SECONDS } from "@/lib/auth/jwt";
import { ACCESS_COOKIE, REFRESH_COOKIE, cookieOptions } from "@/lib/auth/session";
import { handleApiError, jsonError, rateLimit, clientKey } from "@/lib/api-utils";
import { authUnavailableResponse, verifyAuthDatabase } from "@/lib/auth/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!(await verifyAuthDatabase())) {
      return authUnavailableResponse();
    }

    if (!rateLimit(`login:${clientKey(req)}`, 15, 10 * 60 * 1000)) {
      return jsonError("Too many login attempts. Try again later.", 429);
    }

    const body = await req.json();
    const input = loginSchema.parse(body);

    const [user] = await getDb().select().from(users).where(eq(users.email, input.email)).limit(1);
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      return jsonError("Invalid email or password", 401);
    }

    const jti = crypto.randomUUID();
    const refreshToken = signRefreshToken({ sub: user.id, jti });
    await getDb().insert(refreshTokens).values({
      id: jti,
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    });
    await getDb().insert(activityEvents).values({ userId: user.id, type: "login", message: "Signed in", meta: {} });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, name: user.name, role: user.role });

    const res = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    res.cookies.set(ACCESS_COOKIE, accessToken, { ...cookieOptions, maxAge: 15 * 60 });
    res.cookies.set(REFRESH_COOKIE, refreshToken, { ...cookieOptions, maxAge: REFRESH_TOKEN_TTL_SECONDS });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
