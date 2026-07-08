import { NextResponse } from "next/server";
import { getAuthStatus } from "@/lib/auth/availability";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Reports whether authentication is configured and whether PostgreSQL is reachable. */
export async function GET() {
  const status = await getAuthStatus();
  return NextResponse.json(status);
}
