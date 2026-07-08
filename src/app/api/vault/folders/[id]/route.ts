import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { vaultFolders } from "@/db/schema";
import { requireSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api-utils";
import { featureUnavailableResponse, isAuthAvailable } from "@/lib/auth/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();
    const { id } = await params;
    await getDb().delete(vaultFolders).where(and(eq(vaultFolders.id, id), eq(vaultFolders.userId, session.sub)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
