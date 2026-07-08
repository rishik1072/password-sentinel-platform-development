/**
 * Runtime environment helpers. Database credentials are validated only when a
 * connection is requested — never at module import or app startup.
 */

const DATABASE_URL_KEYS = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL_NON_POOLING",
] as const;

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export class DatabaseNotConfiguredError extends Error {
  readonly status = 503;
  readonly code = "DATABASE_NOT_CONFIGURED";

  constructor() {
    super(
      "Database is not configured. Set the DATABASE_URL environment variable (see .env.example). " +
        "Public pages and client-side tools work without it; sign-in, vault, dashboard, and audit history require PostgreSQL.",
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

function readDatabaseUrlFromEnv(): { url: string; source: string } | null {
  for (const key of DATABASE_URL_KEYS) {
    const value = process.env[key]?.trim();
    if (value) return { url: value, source: key };
  }
  return null;
}

/** Returns true when a PostgreSQL URL is present. Never throws. */
export function isDatabaseConfigured(): boolean {
  return readDatabaseUrlFromEnv() !== null;
}

/** Which env var supplied the database URL (for diagnostics only). */
export function getDatabaseUrlSource(): string | null {
  return readDatabaseUrlFromEnv()?.source ?? null;
}

/** Returns the PostgreSQL connection string or null. Never throws. */
export function getDatabaseUrl(): string | null {
  return readDatabaseUrlFromEnv()?.url ?? null;
}

/** Validates a database URL is configured and returns it. Throws only when a DB connection is needed. */
export function requireDatabaseUrl(): string {
  const url = getDatabaseUrl();
  if (!url) {
    throw new DatabaseNotConfiguredError();
  }
  return url;
}

export function getRequiredEnv(name: string, devFallback?: string): string {
  const value = process.env[name];
  if (value) return value;
  if (isProduction()) {
    throw new Error(`${name} is required in production`);
  }
  if (devFallback !== undefined) return devFallback;
  throw new Error(`${name} is required`);
}

export function getJwtSecret(): string {
  return getRequiredEnv("JWT_SECRET", "insecure-dev-secret-change-me");
}

export function getJwtRefreshSecret(): string {
  return process.env.JWT_REFRESH_SECRET ?? `${getJwtSecret()}-refresh`;
}

export function getVaultEncryptionKey(): string {
  return process.env.VAULT_ENCRYPTION_KEY ?? getJwtSecret();
}

/** Public app URL for metadata and links. Falls back to Vercel auto URL in preview/production. */
export function getAppUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;
  return "http://localhost:3000";
}

/** True when running on Vercel (preview or production). */
export function isVercel(): boolean {
  return process.env.VERCEL === "1";
}
