import { and, count, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { dailyPlans, exerciseLogs, foodLogs } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";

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
      columns: {
        planDate: true,
        calorieBudget: true,
        tdee: true,
      },
    });

    const eatenByDay = new Map<string, number>();
    const burnedByDay = new Map<string, number>();

    if (rows.length > 0) {
      const dates = rows.map((r) => r.planDate);
      const minDate = dates.reduce((a, b) => (a < b ? a : b));
      const maxDate = dates.reduce((a, b) => (a > b ? a : b));
      const rangeStart = new Date(`${minDate}T00:00:00+07:00`);
      const rangeEndExclusive = new Date(`${maxDate}T00:00:00+07:00`);
      rangeEndExclusive.setDate(rangeEndExclusive.getDate() + 1);

      const foodDayExpr = sql<string>`to_char(${foodLogs.loggedAt} AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`;
      const foodAgg = await db
        .select({
          day: foodDayExpr,
          total: sql<string>`coalesce(sum(${foodLogs.calories}), 0)`,
        })
        .from(foodLogs)
        .where(
          and(
            eq(foodLogs.userId, user.id),
            gte(foodLogs.loggedAt, rangeStart),
            lt(foodLogs.loggedAt, rangeEndExclusive),
            isNull(foodLogs.deletedAt),
          ),
        )
        .groupBy(foodDayExpr);

      for (const row of foodAgg) {
        eatenByDay.set(row.day, Number(row.total || 0));
      }

      const exerciseDayExpr = sql<string>`to_char(${exerciseLogs.loggedAt} AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD')`;
      const exerciseAgg = await db
        .select({
          day: exerciseDayExpr,
          total: sql<string>`coalesce(sum(${exerciseLogs.caloriesBurned}), 0)`,
        })
        .from(exerciseLogs)
        .where(
          and(
            eq(exerciseLogs.userId, user.id),
            gte(exerciseLogs.loggedAt, rangeStart),
            lt(exerciseLogs.loggedAt, rangeEndExclusive),
            isNull(exerciseLogs.deletedAt),
          ),
        )
        .groupBy(exerciseDayExpr);

      for (const row of exerciseAgg) {
        burnedByDay.set(row.day, Number(row.total || 0));
      }
    }

    const items = rows.map((p) => {
      const caloriesEaten = eatenByDay.get(p.planDate) || 0;
      const caloriesBurned = burnedByDay.get(p.planDate) || 0;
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
    });

    return NextResponse.json({
      items,
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
    });
  } catch (e) {
    return apiErrorResponse(e, "plans.list");
  }
}
