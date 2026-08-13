import { NextResponse } from "next/server";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { runWeeklySummaries } from "@/lib/nutrition/weekly";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request) {
  try {
    assertCronAuthorized(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const force = new URL(req.url).searchParams.get("force") === "1";
  const result = await runWeeklySummaries({ force, onlyIfSunday: !force });
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(req: Request) {
  return GET(req);
}
