import { and, eq, gte, lt, sql } from "drizzle-orm";
import { trackEvent } from "@/lib/analytics";
import { getDb } from "@/lib/db/client";
import {
  dailyPlans,
  foodLogs,
  notificationLogs,
  userProfiles,
  users,
  weightLogs,
} from "@/lib/db/schema";
import { dailyPlanFlexMessage } from "@/lib/line/flex-messages";
import { pushMessage } from "@/lib/line/client";
import { getNotificationPrefs } from "@/lib/notifications/prefs";
import { buildSuggestedPlan } from "@/lib/nutrition/plan-engine";
import {
  ActivityLevel,
  CalorieGoalPresetId,
  EatingStyle,
  ExerciseFrequency,
  ExerciseType,
  Gender,
  IfProtocol,
  ageFromBirthDate,
  buildDailyPlanSummary,
  calcBmr,
  calcCalorieBudget,
  calcTdee,
  eatingStyleLabel,
  parseSuggestedPlan,
  type SuggestedPlanPayload,
} from "@/lib/nutrition/tdee";
import { listActiveGroupsForUser } from "@/lib/tenant";
import { bangkokDateString, getAppBaseUrl } from "@/lib/utils";

export type GeneratedDailyPlan = {
  planDate: string;
  tdee: number;
  budget: number;
  displayName: string;
  payload: SuggestedPlanPayload;
  summaryText: string;
};

function hhmmFromTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  return `${String(Number(m[1])).padStart(2, "0")}:${m[2]}`;
}

export async function generateDailyPlanForUser(
  userId: string,
): Promise<GeneratedDailyPlan | null> {
  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, userId),
  });
  if (!user || !profile?.onboardingCompleted) return null;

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
  const presetId = (profile.calorieGoalPreset as CalorieGoalPresetId | null) || null;
  const { budget } = calcCalorieBudget({
    tdee,
    currentWeightKg: weight,
    targetWeightKg: Number(profile.targetWeightKg || weight),
    targetDate: profile.targetDate,
    gender,
    presetId,
  });

  const payload = buildSuggestedPlan({
    calorieBudget: budget,
    activityLevel: activity,
    eatingStyle: (profile.eatingStyle as EatingStyle | null) || null,
    ifProtocol: (profile.ifProtocol as IfProtocol | null) || null,
    ifWindowStart: hhmmFromTime(profile.ifWindowStart),
    exerciseFrequency: (profile.exerciseFrequency as ExerciseFrequency | null) || null,
    exerciseTypes: (profile.exerciseTypes as ExerciseType[] | null) || null,
  });

  const displayName = user.displayName || "คุณ";
  const summaryText = buildDailyPlanSummary({
    displayName,
    tdee,
    calorieBudget: budget,
    meals: payload.meals,
    workouts: payload.workouts,
    eatingStyle: payload.eatingStyle,
    ifWindow: payload.ifWindow,
  });

  const planDate = bangkokDateString();
  await db
    .insert(dailyPlans)
    .values({
      userId,
      planDate,
      tdee: String(tdee),
      calorieBudget: String(budget),
      suggestedMeals: payload,
      habitReminders: [{ time: "21:00", message: "จดน้ำหนักพรุ่งนี้เช้าด้วยนะ" }],
      summaryText,
    })
    .onConflictDoUpdate({
      target: [dailyPlans.userId, dailyPlans.planDate],
      set: {
        tdee: String(tdee),
        calorieBudget: String(budget),
        suggestedMeals: payload,
        habitReminders: [{ time: "21:00", message: "จดน้ำหนักพรุ่งนี้เช้าด้วยนะ" }],
        summaryText,
      },
    });

  return { planDate, tdee, budget, displayName, payload, summaryText };
}

export async function pushDailyPlanToGroups(
  userId: string,
  plan: GeneratedDailyPlan,
): Promise<{ groups: number; ok: boolean }> {
  const groups = await listActiveGroupsForUser(userId);
  if (groups.length === 0) {
    return { groups: 0, ok: true };
  }

  const db = getDb();
  const flex = dailyPlanFlexMessage({
    displayName: plan.displayName,
    calorieBudget: plan.budget,
    tdee: plan.tdee,
    meals: plan.payload.meals,
    workouts: plan.payload.workouts,
    eatingStyleLabel: plan.payload.eatingStyle
      ? eatingStyleLabel(plan.payload.eatingStyle)
      : null,
    ifWindow: plan.payload.ifWindow || null,
    dashboardUrl: `${getAppBaseUrl()}/liff/dashboard`,
  });

  let ok = true;
  for (const g of groups) {
    try {
      await pushMessage(g.lineGroupId, [flex]);
      await db.insert(notificationLogs).values({
        userId,
        groupId: g.groupId,
        type: "daily_plan",
        payload: { planDate: plan.planDate, calorieBudget: plan.budget, channel: "group" },
        status: "sent",
      });
    } catch (e) {
      ok = false;
      await db.insert(notificationLogs).values({
        userId,
        groupId: g.groupId,
        type: "daily_plan",
        payload: {
          planDate: plan.planDate,
          error: e instanceof Error ? e.message : "push failed",
          channel: "group",
        },
        status: "failed",
      });
    }
  }

  if (ok) await trackEvent("daily_plan_sent", { userId });
  return { groups: groups.length, ok };
}

/** Generate plan and push Flex to active groups (respects notification prefs). */
export async function generateAndPushDailyPlanForUser(userId: string) {
  const prefs = await getNotificationPrefs(userId);
  if (!prefs.dailyPlanEnabled) {
    return { skipped: true as const, reason: "prefs_disabled" };
  }

  const plan = await generateDailyPlanForUser(userId);
  if (!plan) return null;

  const push = await pushDailyPlanToGroups(userId, plan);
  return { ...plan, ...push };
}

/** After onboarding: always write today's plan; push only if prefs allow. */
export async function generateDailyPlanAfterOnboarding(userId: string) {
  const plan = await generateDailyPlanForUser(userId);
  if (!plan) return null;

  const prefs = await getNotificationPrefs(userId);
  if (!prefs.dailyPlanEnabled) {
    return { ...plan, pushed: false as const, reason: "prefs_disabled" };
  }

  const push = await pushDailyPlanToGroups(userId, plan);
  return { ...plan, pushed: true as const, ...push };
}

export { parseSuggestedPlan };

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
