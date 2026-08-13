import { NextResponse } from "next/server";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { sendHabitEveningPings } from "@/lib/habits";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Habit evening pings only — weekly runs via /api/cron/weekly-summary */
export async function GET(req: Request) {
  try {
    assertCronAuthorized(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const habit = await sendHabitEveningPings();
  return NextResponse.json({ ok: true, habit });
}

export async function POST(req: Request) {
  return GET(req);
}
