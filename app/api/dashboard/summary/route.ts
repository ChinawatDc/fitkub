import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { getDayCalorieSummary } from "@/lib/nutrition/plans";
import { bangkokDateString } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const db = getDb();
    const planDate = bangkokDateString();
    const summary = await getDayCalorieSummary(user.id, planDate);
    const recentFood = await db.query.foodLogs.findMany({
      where: and(eq(foodLogs.userId, user.id), isNull(foodLogs.deletedAt)),
      limit: 5,
    });
    return NextResponse.json({
      planDate,
      plan: summary.plan,
      caloriesToday: summary.eaten,
      caloriesBurnedToday: summary.burned,
      caloriesNetToday: summary.net,
      caloriesRemaining: summary.remaining,
      recentFoodCount: recentFood.length,
    });
  } catch (e) {
    return lineAuthErrorResponse(e);
  }
}
