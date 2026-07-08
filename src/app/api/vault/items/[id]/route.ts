import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { vaultItems } from "@/db/schema";
import { requireSession } from "@/lib/auth/session";
import { handleApiError, jsonError } from "@/lib/api-utils";
import { featureUnavailableResponse, isAuthAvailable } from "@/lib/auth/availability";
import { vaultItemSchema } from "@/lib/validation/vault";
import { encryptSecret, decryptSecret } from "@/lib/crypto/vault-crypto";
import { analyzePasswordStrength } from "@/lib/security/strength-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();
    const { id } = await params;
    const input = vaultItemSchema.partial({ password: true }).parse(await req.json());

    const [existing] = await getDb()
      .select()
      .from(vaultItems)
      .where(and(eq(vaultItems.id, id), eq(vaultItems.userId, session.sub)))
      .limit(1);
    if (!existing) return jsonError("Not found", 404);

    let history = existing.history;
    let encryptedPassword = existing.encryptedPassword;
    let strengthScore = existing.strengthScore;

    if (input.password && decryptSecret(existing.encryptedPassword) !== input.password) {
      history = [...existing.history, { value: decryptSecret(existing.encryptedPassword), changedAt: new Date().toISOString() }].slice(-10);
      encryptedPassword = encryptSecret(input.password);
      strengthScore = analyzePasswordStrength(input.password, { email: session.email, username: session.name }).score;
    }

    const [updated] = await getDb()
      .update(vaultItems)
      .set({
        title: input.title ?? existing.title,
        username: input.username !== undefined ? input.username : existing.username,
        url: input.url !== undefined ? input.url : existing.url,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        tags: input.tags ?? existing.tags,
        favorite: input.favorite ?? existing.favorite,
        folderId: input.folderId !== undefined ? input.folderId : existing.folderId,
        encryptedPassword,
        strengthScore,
        history,
        updatedAt: new Date(),
      })
      .where(eq(vaultItems.id, id))
      .returning();

    return NextResponse.json({
      item: {
        id: updated.id,
        title: updated.title,
        username: updated.username,
        url: updated.url,
        notes: updated.notes,
        tags: updated.tags,
        favorite: updated.favorite,
        folderId: updated.folderId,
        password: decryptSecret(updated.encryptedPassword),
        strengthScore: updated.strengthScore,
        history: updated.history,
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();
    const { id } = await params;
    await getDb().delete(vaultItems).where(and(eq(vaultItems.id, id), eq(vaultItems.userId, session.sub)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
