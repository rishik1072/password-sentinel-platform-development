import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { auditRuns, activityEvents } from "@/db/schema";
import { extractPasswordsFromFile, runPolicyAudit } from "@/lib/policy/auditor";
import { handleApiError, rateLimit, clientKey, jsonError } from "@/lib/api-utils";
import { getSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/env";
import { desc, eq } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  fileName: z.string().max(255),
  content: z.string().max(2_000_000),
  policy: z.enum(["nist", "owasp", "enterprise"]).default("nist"),
});

export async function POST(req: Request) {
  try {
    if (!rateLimit(`policy-audit:${clientKey(req)}`, 10, 5 * 60 * 1000)) {
      return jsonError("Rate limit exceeded", 429);
    }
    const body = await req.json();
    const input = schema.parse(body);

    const passwords = extractPasswordsFromFile(input.fileName, input.content).slice(0, 5000);
    if (passwords.length === 0) {
      return jsonError("No passwords could be parsed from the uploaded file", 422);
    }

    const report = runPolicyAudit(passwords, input.policy);

    const session = await getSession();
    let auditId: string | null = null;
    if (session && isDatabaseConfigured()) {
      const [row] = await getDb()
        .insert(auditRuns)
        .values({
          userId: session.sub,
          fileName: input.fileName,
          policy: input.policy,
          totalCount: report.totalCount,
          weakCount: report.weakCount,
          reusedCount: report.reusedCount,
          compromisedCount: report.compromisedCount,
          avgScore: report.avgScore,
          results: report,
        })
        .returning({ id: auditRuns.id });
      auditId = row.id;

      await getDb().insert(activityEvents).values({
        userId: session.sub,
        type: "policy_audit",
        message: `Audited ${report.totalCount} passwords against ${report.policy.name} (${report.compliantCount} compliant)`,
        meta: { auditId, avgScore: report.avgScore },
      });
    }

    return NextResponse.json({ report, auditId });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || !isDatabaseConfigured()) return NextResponse.json({ audits: [] });
    const rows = await getDb()
      .select()
      .from(auditRuns)
      .where(eq(auditRuns.userId, session.sub))
      .orderBy(desc(auditRuns.createdAt))
      .limit(20);
    return NextResponse.json({ audits: rows });
  } catch (err) {
    return handleApiError(err);
  }
}
