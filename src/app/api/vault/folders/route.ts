import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { vaultFolders } from "@/db/schema";
import { requireSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api-utils";
import { featureUnavailableResponse, isAuthAvailable } from "@/lib/auth/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();
    const folders = await getDb().select().from(vaultFolders).where(eq(vaultFolders.userId, session.sub));
    return NextResponse.json({ folders });
  } catch (err) {
    return handleApiError(err);
  }
}

const createSchema = z.object({ name: z.string().min(1).max(80), color: z.string().max(20).optional() });

export async function POST(req: Request) {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();
    const input = createSchema.parse(await req.json());
    const [folder] = await getDb()
      .insert(vaultFolders)
      .values({ userId: session.sub, name: input.name, color: input.color ?? "#D4FF3F" })
      .returning();
    return NextResponse.json({ folder }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
