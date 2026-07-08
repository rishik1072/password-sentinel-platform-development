import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzePasswordStrength } from "@/lib/security/strength-engine";
import { handleApiError, rateLimit, clientKey, jsonError } from "@/lib/api-utils";
import { getSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/env";
import { getDb } from "@/db";
import { activityEvents } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  password: z.string().max(512),
  email: z.string().optional(),
  username: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    if (!rateLimit(`strength:${clientKey(req)}`, 60, 60 * 1000)) {
      return jsonError("Rate limit exceeded", 429);
    }
    const body = await req.json();
    const input = schema.parse(body);
    const report = analyzePasswordStrength(input.password, { email: input.email, username: input.username });

    const session = await getSession();
    if (session && isDatabaseConfigured()) {
      await getDb().insert(activityEvents).values({
        userId: session.sub,
        type: "strength_check",
        message: `Analyzed a password — score ${report.score}/100`,
        meta: { score: report.score, label: report.label },
      });
    }

    return NextResponse.json({ report });
  } catch (err) {
    return handleApiError(err);
  }
}
