import { getDb } from "@/db";
import { isDatabaseConfigured } from "@/lib/env";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return Response.json({
      ok: true,
      database: "not_configured",
      message: "DATABASE_URL is not set. Public pages are available; database-backed features are disabled.",
    });
  }

  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ ok: true, database: "connected" });
  } catch {
    return Response.json({ ok: false, database: "error" }, { status: 503 });
  }
}
