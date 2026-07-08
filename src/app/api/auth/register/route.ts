import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users, refreshTokens, activityEvents } from "@/db/schema";
import { registerSchema } from "@/lib/validation/auth";
import { hashPassword } from "@/lib/auth/password";
import { hashToken } from "@/lib/auth/password";
import { signAccessToken, signRefreshToken, REFRESH_TOKEN_TTL_SECONDS } from "@/lib/auth/jwt";
import { ACCESS_COOKIE, REFRESH_COOKIE, cookieOptions } from "@/lib/auth/session";
import { handleApiError, jsonError, rateLimit, clientKey } from "@/lib/api-utils";
import { authUnavailableResponse, verifyAuthDatabase } from "@/lib/auth/availability";
import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    if (!(await verifyAuthDatabase())) {
      return authUnavailableResponse();
    }

    if (!rateLimit(`register:${clientKey(req)}`, 10, 10 * 60 * 1000)) {
      return jsonError("Too many attempts. Try again later.", 429);
    }

    const body = await req.json();
    const input = registerSchema.parse(body);

    const existing = await getDb().select().from(users).where(eq(users.email, input.email)).limit(1);
    if (existing.length > 0) {
      return jsonError("An account with this email already exists", 409);
    }

    const passwordHash = await hashPassword(input.password);
    const [user] = await getDb()
      .insert(users)
      .values({ email: input.email, name: input.name, passwordHash })
      .returning();

    const jti = crypto.randomUUID();
    const refreshToken = signRefreshToken({ sub: user.id, jti });
    await getDb().insert(refreshTokens).values({
      id: jti,
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
    });

    await getDb().insert(activityEvents).values({
      userId: user.id,
      type: "account_created",
      message: "Account created",
      meta: {},
    });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, name: user.name, role: user.role });

    const res = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
    res.cookies.set(ACCESS_COOKIE, accessToken, { ...cookieOptions, maxAge: 15 * 60 });
    res.cookies.set(REFRESH_COOKIE, refreshToken, { ...cookieOptions, maxAge: REFRESH_TOKEN_TTL_SECONDS });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
