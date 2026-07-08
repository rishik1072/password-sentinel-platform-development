import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAccountBreaches } from "@/lib/breach/hibp";
import { handleApiError, rateLimit, clientKey, jsonError } from "@/lib/api-utils";
import { maskEmail } from "@/lib/utils";
import { getSession } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/env";
import { getDb } from "@/db";
import { breachChecks, activityEvents } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  try {
    if (!rateLimit(`breach-acct:${clientKey(req)}`, 10, 60 * 1000)) {
      return jsonError("Rate limit exceeded", 429);
    }
    const body = await req.json();
    const { email } = schema.parse(body);
    const result = await checkAccountBreaches(email);

    const session = await getSession();
    if (session && result.available && isDatabaseConfigured()) {
      await getDb().insert(breachChecks).values({
        userId: session.sub,
        queryType: "email",
        maskedQuery: maskEmail(email),
        pwnedCount: result.breaches.reduce((s, b) => s + b.pwnCount, 0),
        breachCount: result.breachCount,
        riskLevel: result.riskLevel,
        details: result,
      });
      await getDb().insert(activityEvents).values({
        userId: session.sub,
        type: "breach_check_account",
        message: result.breachCount > 0 ? `Email found in ${result.breachCount} breaches` : "Email not found in known breaches",
        meta: { count: result.breachCount },
      });
    }

    return NextResponse.json({ result });
  } catch (err) {
    return handleApiError(err);
  }
}
