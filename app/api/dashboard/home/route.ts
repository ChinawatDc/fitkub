import { and, count, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { foodLogs, userProfiles } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { dashboardSummaryPayload } from "@/lib/nutrition/dashboard-payload";
import { getDayCalorieSummary } from "@/lib/nutrition/plans";
import { bangkokDateString } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const db = getDb();
    const planDate = bangkokDateString();
    const [summary, recentFood, profile] = await Promise.all([
      getDayCalorieSummary(user.id, planDate),
      db
        .select({ n: count() })
        .from(foodLogs)
        .where(and(eq(foodLogs.userId, user.id), isNull(foodLogs.deletedAt))),
      db.query.userProfiles.findFirst({
        where: eq(userProfiles.userId, user.id),
      }),
    ]);
    return NextResponse.json({
      user,
      profile: profile ?? null,
      ...dashboardSummaryPayload(summary, Number(recentFood[0]?.n || 0), planDate),
    });
  } catch (e) {
    return apiErrorResponse(e, "dashboard.home");
  }
}
