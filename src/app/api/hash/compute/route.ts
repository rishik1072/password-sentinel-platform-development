import { NextResponse } from "next/server";
import { z } from "zod";
import { computeAllHashes } from "@/lib/hashing/hash-lab";
import { handleApiError, rateLimit, clientKey, jsonError } from "@/lib/api-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const schema = z.object({
  input: z.string().min(1).max(1024),
  algorithms: z.array(z.string()).optional(),
});

export async function POST(req: Request) {
  try {
    if (!rateLimit(`hash:${clientKey(req)}`, 60, 60 * 1000)) {
      return jsonError("Rate limit exceeded", 429);
    }
    const body = await req.json();
    const input = schema.parse(body);
    const results = await computeAllHashes(input.input, input.algorithms);
    return NextResponse.json({ results });
  } catch (err) {
    return handleApiError(err);
  }
}
