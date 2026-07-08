import { NextResponse } from "next/server";
import { z } from "zod";
import { answerQuestion, explainStrengthReport } from "@/lib/advisor/engine";
import { analyzePasswordStrength } from "@/lib/security/strength-engine";
import { handleApiError, rateLimit, clientKey, jsonError } from "@/lib/api-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  question: z.string().min(1).max(500).optional(),
  password: z.string().max(512).optional(),
});

export async function POST(req: Request) {
  try {
    if (!rateLimit(`advisor:${clientKey(req)}`, 60, 60 * 1000)) {
      return jsonError("Rate limit exceeded", 429);
    }
    const body = await req.json();
    const input = schema.parse(body);

    if (input.password) {
      const report = analyzePasswordStrength(input.password);
      return NextResponse.json({ answer: explainStrengthReport(report) });
    }

    if (input.question) {
      return NextResponse.json({ answer: answerQuestion(input.question) });
    }

    return jsonError("Provide a question or a password to analyze", 422);
  } catch (err) {
    return handleApiError(err);
  }
}
