import { and, eq, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { dailyPlans, foodLogs, userProfiles, weightLogs } from "@/lib/db/schema";
import { bangkokDateString } from "@/lib/utils";
import {
  ActivityLevel,
  Gender,
  ageFromBirthDate,
  buildDailyPlanSummary,
  calcBmr,
  calcCalorieBudget,
  calcTdee,
  defaultSuggestedMeals,
} from "@/lib/nutrition/tdee";
import { pushMessage } from "@/lib/line/client";
import { getNotificationPrefs } from "@/lib/notifications/prefs";
import { notificationLogs, users } from "@/lib/db/schema";
import { trackEvent } from "@/lib/analytics";

export async function generateAndPushDailyPlanForUser(userId: string) {
  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, userId),
  });
  if (!user || !profile?.onboardingCompleted) return null;

  const prefs = await getNotificationPrefs(userId);
  if (!prefs.dailyPlanEnabled) {
    return { skipped: true as const, reason: "prefs_disabled" };
  }

  const weight = Number(profile.currentWeightKg || profile.startingWeightKg || 0);
  const height = Number(profile.heightCm || 0);
  if (!weight || !height || !profile.birthDate || !profile.gender || !profile.activityLevel) {
    return null;
  }

  const gender = profile.gender as Gender;
  const activity = profile.activityLevel as ActivityLevel;
  const age = ageFromBirthDate(profile.birthDate);
  const bmr = calcBmr({ weightKg: weight, heightCm: height, ageYears: age, gender });
  const tdee = calcTdee(bmr, activity);
  const { budget } = calcCalorieBudget({
    tdee,
    currentWeightKg: weight,
    targetWeightKg: Number(profile.targetWeightKg || weight),
    targetDate: profile.targetDate,
    gender,
  });
  const suggested = defaultSuggestedMeals(budget);
  const summary = buildDailyPlanSummary({
    displayName: user.displayName || "คุณ",
    tdee,
    calorieBudget: budget,
    suggestedMeals: suggested,
  });

  const planDate = bangkokDateString();
  await db
    .insert(dailyPlans)
    .values({
      userId,
      planDate,
      tdee: String(tdee),
      calorieBudget: String(budget),
      suggestedMeals: suggested,
      habitReminders: [{ time: "21:00", message: "จดน้ำหนักพรุ่งนี้เช้าด้วยนะ" }],
      summaryText: summary,
    })
    .onConflictDoUpdate({
      target: [dailyPlans.userId, dailyPlans.planDate],
      set: {
        tdee: String(tdee),
        calorieBudget: String(budget),
        suggestedMeals: suggested,
        summaryText: summary,
      },
    });

  try {
    await pushMessage(user.lineUserId, [{ type: "text", text: summary }]);
    await db.insert(notificationLogs).values({
      userId,
      type: "daily_plan",
      payload: { planDate, calorieBudget: budget },
      status: "sent",
    });
    await trackEvent("daily_plan_sent", { userId });
  } catch (e) {
    await db.insert(notificationLogs).values({
      userId,
      type: "daily_plan",
      payload: { planDate, error: e instanceof Error ? e.message : "push failed" },
      status: "failed",
    });
    throw e;
  }

  return { planDate, tdee, budget };
}

export async function sumCaloriesToday(userId: string) {
  const db = getDb();
  const start = new Date(`${bangkokDateString()}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      total: sql<string>`coalesce(sum(${foodLogs.calories}), 0)`,
    })
    .from(foodLogs)
    .where(
      and(eq(foodLogs.userId, userId), gte(foodLogs.loggedAt, start), lt(foodLogs.loggedAt, end)),
    );
  return Number(rows[0]?.total || 0);
}

export async function upsertWeight(userId: string, weightKg: number) {
  const db = getDb();
  const loggedAt = bangkokDateString();
  await db
    .insert(weightLogs)
    .values({
      userId,
      weightKg: String(weightKg),
      loggedAt,
    })
    .onConflictDoUpdate({
      target: [weightLogs.userId, weightLogs.loggedAt],
      set: { weightKg: String(weightKg) },
    });
  await db
    .update(userProfiles)
    .set({ currentWeightKg: String(weightKg), updatedAt: new Date() })
    .where(eq(userProfiles.userId, userId));
}
