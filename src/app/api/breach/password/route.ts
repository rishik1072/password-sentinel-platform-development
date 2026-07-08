import { NextResponse } from "next/server";
import { z } from "zod";
import { checkPasswordBreach } from "@/lib/breach/hibp";
import { handleApiError, rateLimit, clientKey, jsonError } from "@/lib/api-utils";
import { getSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/env";
import { getDb } from "@/db";
import { breachChecks, activityEvents } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ password: z.string().min(1).max(512) });

export async function POST(req: Request) {
  try {
    if (!rateLimit(`breach-pw:${clientKey(req)}`, 20, 60 * 1000)) {
      return jsonError("Rate limit exceeded", 429);
    }
    const body = await req.json();
    const { password } = schema.parse(body);
    const result = await checkPasswordBreach(password);

    const session = await getSession();
    if (session && isDatabaseConfigured()) {
      await getDb().insert(breachChecks).values({
        userId: session.sub,
        queryType: "password",
        maskedQuery: `hash-prefix:${result.hashPrefix}`,
        pwnedCount: result.count,
        breachCount: result.pwned ? 1 : 0,
        riskLevel: result.riskLevel,
        details: result,
      });
      await getDb().insert(activityEvents).values({
        userId: session.sub,
        type: "breach_check_password",
        message: result.pwned ? `Password found in ${result.count.toLocaleString()} breaches` : "Password not found in known breaches",
        meta: { count: result.count },
      });
    }

    return NextResponse.json({ result });
  } catch (err) {
    return handleApiError(err);
  }
}
