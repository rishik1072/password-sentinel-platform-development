import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const SALT_ROUNDS = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** Hash opaque tokens (refresh tokens) at rest with a fast, non-reversible digest. */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
