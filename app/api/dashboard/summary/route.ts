import { and, count, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { getDayCalorieSummary } from "@/lib/nutrition/plans";
import { bangkokDateString } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const db = getDb();
    const planDate = bangkokDateString();
    const [summary, recentFood] = await Promise.all([
      getDayCalorieSummary(user.id, planDate),
      db
        .select({ n: count() })
        .from(foodLogs)
        .where(and(eq(foodLogs.userId, user.id), isNull(foodLogs.deletedAt))),
    ]);
    const plan = summary.plan
      ? {
          calorieBudget: summary.plan.calorieBudget,
          tdee: summary.plan.tdee,
          summaryText: summary.plan.summaryText,
          suggestedMeals: summary.plan.suggestedMeals,
        }
      : null;
    return NextResponse.json({
      planDate,
      plan,
      caloriesToday: summary.eaten,
      caloriesBurnedToday: summary.burned,
      caloriesNetToday: summary.net,
      caloriesRemaining: summary.remaining,
      recentFoodCount: Number(recentFood[0]?.n || 0),
    });
  } catch (e) {
    return apiErrorResponse(e, "dashboard.summary");
  }
}
