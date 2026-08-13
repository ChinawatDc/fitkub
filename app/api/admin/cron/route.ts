import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { sendHabitEveningPings } from "@/lib/habits";
import { expireUnverifiedGroups } from "@/lib/line/webhook-handlers";
import { generateAndPushDailyPlanForUser } from "@/lib/nutrition/plans";
import { runWeeklySummaries } from "@/lib/nutrition/weekly";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const body = (await req.json()) as { job?: string; userId?: string };
  if (body.job === "verify-expiry") {
    const result = await expireUnverifiedGroups();
    return NextResponse.json({ ok: true, job: body.job, ...result });
  }

  if (body.job === "daily-plan-user") {
    if (!body.userId) {
      return NextResponse.json({ error: "userId required" }, { status: 400 });
    }
    try {
      const result = await generateAndPushDailyPlanForUser(body.userId);
      return NextResponse.json({ ok: true, job: body.job, result });
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : "failed" },
        { status: 400 },
      );
    }
  }

  if (body.job === "daily-plan") {
    const db = getDb();
    const profiles = await db.query.userProfiles.findMany({
      where: eq(userProfiles.onboardingCompleted, true),
    });
    const results: Array<{ userId: string; ok: boolean; error?: string }> = [];
    for (const p of profiles) {
      try {
        await generateAndPushDailyPlanForUser(p.userId);
        results.push({ userId: p.userId, ok: true });
      } catch (e) {
        results.push({
          userId: p.userId,
          ok: false,
          error: e instanceof Error ? e.message : "failed",
        });
      }
    }
    return NextResponse.json({ ok: true, job: body.job, count: results.length, results });
  }

  if (body.job === "habit-evening") {
    const result = await sendHabitEveningPings();
    return NextResponse.json({ ok: true, job: body.job, ...result });
  }

  if (body.job === "weekly-summary") {
    const result = await runWeeklySummaries({ force: true, onlyIfSunday: false });
    return NextResponse.json({ ok: true, job: body.job, ...result });
  }

  return NextResponse.json({ error: "Unknown job" }, { status: 400 });
}
