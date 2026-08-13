import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { expireUnverifiedGroups } from "@/lib/line/webhook-handlers";
import { generateAndPushDailyPlanForUser } from "@/lib/nutrition/plans";

export const runtime = "nodejs";
export const maxDuration = 60;

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }
  const n = Math.max(1, Math.min(concurrency, items.length || 1));
  await Promise.all(Array.from({ length: n }, () => worker()));
  return results;
}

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

  const results = await mapPool(profiles, 3, async (p) => {
    try {
      const out = await generateAndPushDailyPlanForUser(p.userId);
      return {
        userId: p.userId,
        ok: true as const,
        skipped: out && "skipped" in out ? out.skipped : false,
        reason: out && "reason" in out ? out.reason : undefined,
        generated: out && "generated" in out ? out.generated : undefined,
      };
    } catch (e) {
      return {
        userId: p.userId,
        ok: false as const,
        error: e instanceof Error ? e.message : "failed",
      };
    }
  });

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
