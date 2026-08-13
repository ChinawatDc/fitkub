import { NextResponse } from "next/server";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { sendHabitEveningPings } from "@/lib/habits";
import { runWeeklySummaries } from "@/lib/nutrition/weekly";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    assertCronAuthorized(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const forceWeekly = new URL(req.url).searchParams.get("forceWeekly") === "1";
  const habit = await sendHabitEveningPings();
  const weekly = await runWeeklySummaries({
    force: forceWeekly,
    onlyIfSunday: !forceWeekly,
  });

  return NextResponse.json({ ok: true, habit, weekly });
}

export async function POST(req: Request) {
  return GET(req);
}
