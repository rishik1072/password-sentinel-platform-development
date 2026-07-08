import { cookies } from "next/headers";
import { verifyAccessToken, type AccessTokenPayload } from "./jwt";

export const ACCESS_COOKIE = "ps_access";
export const REFRESH_COOKIE = "ps_refresh";

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

/** Reads and verifies the current session from the access-token cookie (server only). */
export async function getSession(): Promise<AccessTokenPayload | null> {
  const store = await cookies();
  const token = store.get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  return verifyAccessToken(token);
}

export async function requireSession(): Promise<AccessTokenPayload> {
  const session = await getSession();
  if (!session) {
    throw Object.assign(new Error("UNAUTHENTICATED"), { status: 401 });
  }
  return session;
}
