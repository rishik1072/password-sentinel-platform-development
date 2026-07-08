import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { vaultItems, activityEvents } from "@/db/schema";
import { requireSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api-utils";
import { featureUnavailableResponse, isAuthAvailable } from "@/lib/auth/availability";
import { vaultItemSchema } from "@/lib/validation/vault";
import { encryptSecret, decryptSecret } from "@/lib/crypto/vault-crypto";
import { analyzePasswordStrength } from "@/lib/security/strength-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serialize(item: typeof vaultItems.$inferSelect, session: { email: string; name: string }) {
  const password = decryptSecret(item.encryptedPassword);
  return {
    id: item.id,
    title: item.title,
    username: item.username,
    url: item.url,
    notes: item.notes,
    tags: item.tags,
    favorite: item.favorite,
    folderId: item.folderId,
    password,
    strengthScore: item.strengthScore,
    history: item.history,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export async function GET() {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();
    const rows = await getDb()
      .select()
      .from(vaultItems)
      .where(eq(vaultItems.userId, session.sub))
      .orderBy(desc(vaultItems.updatedAt));
    return NextResponse.json({ items: rows.map((r) => serialize(r, session)) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();
    const input = vaultItemSchema.parse(await req.json());
    const strength = analyzePasswordStrength(input.password, { email: session.email, username: session.name });

    const [item] = await getDb()
      .insert(vaultItems)
      .values({
        userId: session.sub,
        title: input.title,
        username: input.username ?? null,
        url: input.url ?? null,
        notes: input.notes ?? null,
        tags: input.tags,
        favorite: input.favorite,
        folderId: input.folderId ?? null,
        encryptedPassword: encryptSecret(input.password),
        strengthScore: strength.score,
        history: [],
      })
      .returning();

    await getDb().insert(activityEvents).values({
      userId: session.sub,
      type: "vault_item_created",
      message: `Saved vault entry "${input.title}"`,
      meta: { score: strength.score },
    });

    return NextResponse.json({ item: serialize(item, session) }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
