import { NextResponse } from "next/server";
import { z } from "zod";
import { runAttackSimulations } from "@/lib/attack-sim/simulator";
import { handleApiError, rateLimit, clientKey, jsonError } from "@/lib/api-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.object({ password: z.string().min(1).max(256) });

export async function POST(req: Request) {
  try {
    if (!rateLimit(`attack-sim:${clientKey(req)}`, 30, 60 * 1000)) {
      return jsonError("Rate limit exceeded", 429);
    }
    const body = await req.json();
    const { password } = schema.parse(body);
    const result = await runAttackSimulations(password);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
