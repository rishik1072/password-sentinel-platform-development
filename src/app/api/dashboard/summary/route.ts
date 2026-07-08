import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { vaultItems, auditRuns, breachChecks, activityEvents } from "@/db/schema";
import { requireSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api-utils";
import { featureUnavailableResponse, isAuthAvailable } from "@/lib/auth/availability";
import { decryptSecret } from "@/lib/crypto/vault-crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!isAuthAvailable()) {
      return featureUnavailableResponse();
    }

    const session = await requireSession();

    const [items, audits, breaches, activity] = await Promise.all([
      getDb().select().from(vaultItems).where(eq(vaultItems.userId, session.sub)),
      getDb().select().from(auditRuns).where(eq(auditRuns.userId, session.sub)).orderBy(desc(auditRuns.createdAt)).limit(10),
      getDb().select().from(breachChecks).where(eq(breachChecks.userId, session.sub)).orderBy(desc(breachChecks.createdAt)).limit(10),
      getDb().select().from(activityEvents).where(eq(activityEvents.userId, session.sub)).orderBy(desc(activityEvents.createdAt)).limit(15),
    ]);

    const totalItems = items.length;
    const avgScore = totalItems ? Math.round(items.reduce((s, i) => s + i.strengthScore, 0) / totalItems) : 0;
    const weakItems = items.filter((i) => i.strengthScore < 40).length;
    const strongItems = items.filter((i) => i.strengthScore >= 80).length;
    const reusedPasswordCount = (() => {
      const counts = new Map<string, number>();
      for (const item of items) {
        const plain = decryptSecret(item.encryptedPassword);
        counts.set(plain, (counts.get(plain) ?? 0) + 1);
      }
      return [...counts.values()].filter((c) => c > 1).length;
    })();

    const scoreBuckets = [
      { bucket: "0-19", count: items.filter((i) => i.strengthScore < 20).length },
      { bucket: "20-39", count: items.filter((i) => i.strengthScore >= 20 && i.strengthScore < 40).length },
      { bucket: "40-59", count: items.filter((i) => i.strengthScore >= 40 && i.strengthScore < 60).length },
      { bucket: "60-79", count: items.filter((i) => i.strengthScore >= 60 && i.strengthScore < 80).length },
      { bucket: "80-100", count: items.filter((i) => i.strengthScore >= 80).length },
    ];

    const breachedCount = breaches.filter((b) => b.pwnedCount > 0 || b.breachCount > 0).length;

    const overallScore = Math.round(
      (avgScore * 0.5) +
        ((totalItems ? (strongItems / totalItems) * 100 : 50) * 0.2) +
        ((breaches.length ? ((breaches.length - breachedCount) / breaches.length) * 100 : 70) * 0.2) +
        ((audits.length ? (audits.reduce((s, a) => s + a.avgScore, 0) / audits.length) : 70) * 0.1),
    );

    return NextResponse.json({
      overallScore: Math.max(0, Math.min(100, overallScore)),
      vault: { totalItems, avgScore, weakItems, strongItems, reusedPasswordCount, scoreBuckets },
      audits,
      breaches,
      activity,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
