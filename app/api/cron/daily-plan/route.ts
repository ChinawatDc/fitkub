import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { expireUnverifiedGroups } from "@/lib/line/webhook-handlers";
import { generateAndPushDailyPlanForUser } from "@/lib/nutrition/plans";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    assertCronAuthorized(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const expiry = await expireUnverifiedGroups();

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

  return NextResponse.json({
    ok: true,
    count: results.length,
    results,
    verifyExpiry: expiry,
  });
}

export async function POST(req: Request) {
  return GET(req);
}
