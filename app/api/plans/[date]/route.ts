import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { dailyPlans } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { getDayCalorieSummary } from "@/lib/nutrition/plans";

export const runtime = "nodejs";

type Params = { params: Promise<{ date: string }> };

export async function GET(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
    const { date } = await params;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: "invalid date" }, { status: 400 });
    }

    const db = getDb();
    const plan = await db.query.dailyPlans.findFirst({
      where: and(eq(dailyPlans.userId, user.id), eq(dailyPlans.planDate, date)),
    });
    if (!plan) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const summary = await getDayCalorieSummary(user.id, date);
    return NextResponse.json({
      planDate: date,
      caloriesEaten: Math.round(summary.eaten),
      caloriesBurned: Math.round(summary.burned),
      caloriesNet: Math.round(summary.net),
      caloriesRemaining: summary.remaining != null ? Math.round(summary.remaining) : null,
      plan: {
        calorieBudget: plan.calorieBudget,
        tdee: plan.tdee,
        summaryText: plan.summaryText,
        suggestedMeals: plan.suggestedMeals,
      },
    });
  } catch (e) {
    return apiErrorResponse(e, "plans.by-date");
  }
}
