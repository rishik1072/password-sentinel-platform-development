import { NextResponse } from "next/server";
import { verifyAuthDatabase } from "@/lib/auth/availability";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Reports whether database-backed authentication can connect to PostgreSQL. */
export async function GET() {
  const available = await verifyAuthDatabase();
  return NextResponse.json({
    available,
    reason: available ? undefined : "not_configured_or_unreachable",
  });
}
