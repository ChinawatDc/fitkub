import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { dailyPlans, foodLogs } from "@/lib/db/schema";
import { getBearerToken, verifyLineIdToken } from "@/lib/line/auth";
import { sumCaloriesToday } from "@/lib/nutrition/plans";
import { upsertUserByLineId } from "@/lib/users";
import { bangkokDateString } from "@/lib/utils";

async function authedUser(req: Request) {
  const token = getBearerToken(req);
  if (!token) throw new Error("Unauthorized");
  const id = await verifyLineIdToken(token);
  return upsertUserByLineId({ lineUserId: id.sub, displayName: id.name, pictureUrl: id.picture });
}

export async function GET(req: Request) {
  try {
    const user = await authedUser(req);
    const db = getDb();
    const planDate = bangkokDateString();
    const plan = await db.query.dailyPlans.findFirst({
      where: and(eq(dailyPlans.userId, user.id), eq(dailyPlans.planDate, planDate)),
    });
    const caloriesToday = await sumCaloriesToday(user.id);
    const recentFood = await db.query.foodLogs.findMany({
      where: eq(foodLogs.userId, user.id),
      limit: 5,
    });
    return NextResponse.json({
      planDate,
      plan,
      caloriesToday,
      recentFoodCount: recentFood.length,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 401 },
    );
  }
}
