import type { getDayCalorieSummary } from "@/lib/nutrition/plans";
import { bangkokDateString } from "@/lib/utils";

export function dashboardSummaryPayload(
  summary: Awaited<ReturnType<typeof getDayCalorieSummary>>,
  recentFoodCount: number,
  planDate = bangkokDateString(),
) {
  const plan = summary.plan
    ? {
        calorieBudget: summary.plan.calorieBudget,
        tdee: summary.plan.tdee,
        summaryText: summary.plan.summaryText,
        suggestedMeals: summary.plan.suggestedMeals,
      }
    : null;
  return {
    planDate,
    plan,
    caloriesToday: summary.eaten,
    caloriesBurnedToday: summary.burned,
    caloriesNetToday: summary.net,
    caloriesRemaining: summary.remaining,
    recentFoodCount,
  };
}
