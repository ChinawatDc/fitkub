import { count, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { dailyPlans } from "@/lib/db/schema";
import { lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { sumCaloriesForDate, sumExerciseCaloriesForDate } from "@/lib/nutrition/plans";

export const runtime = "nodejs";

const PAGE_SIZE = 10;

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get("page") || "1") || 1);
    const db = getDb();

    const [totalRow] = await db
      .select({ n: count() })
      .from(dailyPlans)
      .where(eq(dailyPlans.userId, user.id));
    const total = Number(totalRow?.n || 0);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const offset = (page - 1) * PAGE_SIZE;

    const rows = await db.query.dailyPlans.findMany({
      where: eq(dailyPlans.userId, user.id),
      orderBy: [desc(dailyPlans.planDate)],
      limit: PAGE_SIZE,
      offset,
    });

    const items = await Promise.all(
      rows.map(async (p) => {
        const [caloriesEaten, caloriesBurned] = await Promise.all([
          sumCaloriesForDate(user.id, p.planDate),
          sumExerciseCaloriesForDate(user.id, p.planDate),
        ]);
        const budget = p.calorieBudget != null ? Number(p.calorieBudget) : null;
        const net = Math.round(caloriesEaten - caloriesBurned);
        const remaining =
          budget != null ? Math.round(budget - caloriesEaten + caloriesBurned) : null;
        return {
          planDate: p.planDate,
          calorieBudget: p.calorieBudget,
          tdee: p.tdee,
          caloriesEaten: Math.round(caloriesEaten),
          caloriesBurned: Math.round(caloriesBurned),
          caloriesNet: net,
          remaining,
        };
      }),
    );

    return NextResponse.json({
      items,
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
    });
  } catch (e) {
    return lineAuthErrorResponse(e);
  }
}
