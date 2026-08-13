import { NextResponse } from "next/server";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { expireUnverifiedGroups } from "@/lib/line/webhook-handlers";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    assertCronAuthorized(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }
  const result = await expireUnverifiedGroups();
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(req: Request) {
  return GET(req);
}
