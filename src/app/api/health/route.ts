import { verifyDatabaseConnection, verifyDatabaseTables } from "@/lib/auth/availability";
import { getDatabaseUrlSource, isDatabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return Response.json({
      ok: true,
      database: "not_configured",
      configured: false,
      connected: false,
      tablesReady: false,
      source: null,
      message: "DATABASE_URL is not set. Public pages are available; database-backed features are disabled.",
    });
  }

  const connected = await verifyDatabaseConnection();
  const tablesReady = connected ? await verifyDatabaseTables() : false;

  if (!connected) {
    return Response.json(
      {
        ok: false,
        database: "error",
        configured: true,
        connected: false,
        tablesReady: false,
        source: getDatabaseUrlSource(),
      },
      { status: 503 },
    );
  }

  return Response.json({
    ok: true,
    database: tablesReady ? "connected" : "schema_missing",
    configured: true,
    connected: true,
    tablesReady,
    source: getDatabaseUrlSource(),
  });
}
