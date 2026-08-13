import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { dailyPlans, foodLogs } from "@/lib/db/schema";
import { lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { sumCaloriesToday } from "@/lib/nutrition/plans";
import { bangkokDateString } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const db = getDb();
    const planDate = bangkokDateString();
    const plan = await db.query.dailyPlans.findFirst({
      where: and(eq(dailyPlans.userId, user.id), eq(dailyPlans.planDate, planDate)),
    });
    const caloriesToday = await sumCaloriesToday(user.id);
    const recentFood = await db.query.foodLogs.findMany({
      where: and(eq(foodLogs.userId, user.id), isNull(foodLogs.deletedAt)),
      limit: 5,
    });
    return NextResponse.json({
      planDate,
      plan,
      caloriesToday,
      recentFoodCount: recentFood.length,
    });
  } catch (e) {
    return lineAuthErrorResponse(e);
  }
}
