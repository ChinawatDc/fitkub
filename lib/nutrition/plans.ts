import { and, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { trackEvent } from "@/lib/analytics";
import { getDb } from "@/lib/db/client";
import {
  dailyPlans,
  exerciseLogs,
  foodLogs,
  notificationLogs,
  userProfiles,
  users,
  weightLogs,
} from "@/lib/db/schema";
import { dailyPlanFlexMessage } from "@/lib/line/flex-messages";
import type { LineFlexMessage } from "@/lib/line/flex-messages";
import { pushMessage } from "@/lib/line/client";
import { getNotificationPrefs } from "@/lib/notifications/prefs";
import { buildSuggestedPlan } from "@/lib/nutrition/plan-engine";
import { generateDailyMenuWithLlm } from "@/lib/ai/daily-menu";
import { canUseAiMenu, primaryActiveGroupForUser } from "@/lib/tenant";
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
import { hhmmFromTime } from "@/lib/time-hhmm";
import { bangkokDateString, getAppBaseUrl } from "@/lib/utils";

export type GeneratedDailyPlan = {
  planDate: string;
  tdee: number;
  budget: number;
  displayName: string;
  payload: SuggestedPlanPayload;
  summaryText: string;
};

export function toDailyPlanFlex(plan: GeneratedDailyPlan): LineFlexMessage {
  return dailyPlanFlexMessage({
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

  const template = buildSuggestedPlan({
    calorieBudget: budget,
    activityLevel: activity,
    eatingStyle: (profile.eatingStyle as EatingStyle | null) || null,
    ifProtocol: (profile.ifProtocol as IfProtocol | null) || null,
    ifWindowStart: hhmmFromTime(profile.ifWindowStart),
    exerciseFrequency: (profile.exerciseFrequency as ExerciseFrequency | null) || null,
    exerciseTypes: (profile.exerciseTypes as ExerciseType[] | null) || null,
  });

  const group = await primaryActiveGroupForUser(userId);
  const allowLlm = group ? canUseAiMenu(group) : false;

  let payload = template;
  let aiRawResponse: unknown = { source: "template", reason: allowLlm ? null : "plan_gate" };
  if (allowLlm) {
    const llm = await generateDailyMenuWithLlm({
      calorieBudget: budget,
      activityLevel: activity,
      eatingStyle: (profile.eatingStyle as EatingStyle | null) || null,
      ifProtocol: (profile.ifProtocol as IfProtocol | null) || null,
      ifWindowStart: hhmmFromTime(profile.ifWindowStart),
      allergies: profile.allergies || [],
      dietaryPreferences: profile.dietaryPreferences || [],
      fallback: template,
    });
    payload = llm.payload;
    aiRawResponse = llm.raw;
  }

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
      aiRawResponse,
    })
    .onConflictDoUpdate({
      target: [dailyPlans.userId, dailyPlans.planDate],
      set: {
        tdee: String(tdee),
        calorieBudget: String(budget),
        suggestedMeals: payload,
        habitReminders: [{ time: "21:00", message: "จดน้ำหนักพรุ่งนี้เช้าด้วยนะ" }],
        summaryText,
        aiRawResponse,
      },
    });

  return { planDate, tdee, budget, displayName, payload, summaryText };
}

/** Load today's plan if it already exists (no generate). */
export async function getTodayPlanForUser(
  userId: string,
): Promise<GeneratedDailyPlan | null> {
  const db = getDb();
  const planDate = bangkokDateString();
  const existing = await db.query.dailyPlans.findFirst({
    where: and(eq(dailyPlans.userId, userId), eq(dailyPlans.planDate, planDate)),
  });
  if (!existing) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  const payload = parseSuggestedPlan(existing.suggestedMeals);
  return {
    planDate: existing.planDate,
    tdee: Number(existing.tdee || 0),
    budget: Number(existing.calorieBudget || 0),
    displayName: user?.displayName || "คุณ",
    payload,
    summaryText: existing.summaryText || "",
  };
}

/** Load today's plan or generate if missing. */
export async function getOrCreateTodayPlanForUser(
  userId: string,
): Promise<GeneratedDailyPlan | null> {
  const existing = await getTodayPlanForUser(userId);
  if (existing) return existing;
  return generateDailyPlanForUser(userId);
}

/** Push daily plan Flex to the user 1:1 (not group). */
export async function pushDailyPlanToUser(
  userId: string,
  plan: GeneratedDailyPlan,
): Promise<{ ok: boolean }> {
  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user?.lineUserId) return { ok: false };

  const flex = toDailyPlanFlex(plan);

  try {
    await pushMessage(user.lineUserId, [flex]);
    await db.insert(notificationLogs).values({
      userId,
      type: "daily_plan",
      payload: { planDate: plan.planDate, calorieBudget: plan.budget, channel: "line_1to1" },
      status: "sent",
    });
    await trackEvent("daily_plan_sent", { userId });
    return { ok: true };
  } catch (e) {
    await db.insert(notificationLogs).values({
      userId,
      type: "daily_plan",
      payload: {
        planDate: plan.planDate,
        error: e instanceof Error ? e.message : "push failed",
        channel: "line_1to1",
      },
      status: "failed",
    });
    return { ok: false };
  }
}

async function dailyPlanAlreadyPushed(userId: string, planDate: string) {
  const db = getDb();
  const dayStart = new Date(`${planDate}T00:00:00+07:00`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const rows = await db
    .select({ id: notificationLogs.id })
    .from(notificationLogs)
    .where(
      and(
        eq(notificationLogs.userId, userId),
        eq(notificationLogs.type, "daily_plan"),
        eq(notificationLogs.status, "sent"),
        gte(notificationLogs.sentAt, dayStart),
        lt(notificationLogs.sentAt, dayEnd),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** Generate plan only if missing; push Flex 1:1 if not already sent today. */
export async function generateAndPushDailyPlanForUser(userId: string) {
  const prefs = await getNotificationPrefs(userId);
  if (!prefs.dailyPlanEnabled) {
    return { skipped: true as const, reason: "prefs_disabled" };
  }

  let plan = await getTodayPlanForUser(userId);
  let generated = false;
  if (!plan) {
    plan = await generateDailyPlanForUser(userId);
    generated = true;
  }
  if (!plan) return null;

  if (await dailyPlanAlreadyPushed(userId, plan.planDate)) {
    return { skipped: true as const, reason: "already_pushed", generated, planDate: plan.planDate };
  }

  const push = await pushDailyPlanToUser(userId, plan);
  return { ...plan, ...push, generated };
}

/** After onboarding: always write today's plan; push 1:1 only if prefs allow. */
export async function generateDailyPlanAfterOnboarding(userId: string) {
  const plan = await generateDailyPlanForUser(userId);
  if (!plan) return null;

  const prefs = await getNotificationPrefs(userId);
  if (!prefs.dailyPlanEnabled) {
    return { ...plan, pushed: false as const, reason: "prefs_disabled" };
  }

  const push = await pushDailyPlanToUser(userId, plan);
  return { ...plan, pushed: true as const, ...push };
}

export { parseSuggestedPlan };

export async function sumCaloriesForDate(userId: string, isoDate: string) {
  const db = getDb();
  const start = new Date(`${isoDate}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      total: sql<string>`coalesce(sum(${foodLogs.calories}), 0)`,
    })
    .from(foodLogs)
    .where(
      and(
        eq(foodLogs.userId, userId),
        gte(foodLogs.loggedAt, start),
        lt(foodLogs.loggedAt, end),
        isNull(foodLogs.deletedAt),
      ),
    );
  return Number(rows[0]?.total || 0);
}

export async function sumCaloriesToday(userId: string) {
  return sumCaloriesForDate(userId, bangkokDateString());
}

export async function sumExerciseCaloriesForDate(userId: string, isoDate: string) {
  const db = getDb();
  const start = new Date(`${isoDate}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      total: sql<string>`coalesce(sum(${exerciseLogs.caloriesBurned}), 0)`,
    })
    .from(exerciseLogs)
    .where(
      and(
        eq(exerciseLogs.userId, userId),
        gte(exerciseLogs.loggedAt, start),
        lt(exerciseLogs.loggedAt, end),
        isNull(exerciseLogs.deletedAt),
      ),
    );
  return Number(rows[0]?.total || 0);
}

export async function sumExerciseCaloriesToday(userId: string) {
  return sumExerciseCaloriesForDate(userId, bangkokDateString());
}

export async function getDayCalorieSummary(userId: string, isoDate = bangkokDateString()) {
  const db = getDb();
  const start = new Date(`${isoDate}T00:00:00+07:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const result = await db.execute(sql`
    SELECT
      coalesce((
        SELECT sum(calories)
        FROM food_logs
        WHERE user_id = ${userId}::uuid
          AND logged_at >= ${start}
          AND logged_at < ${end}
          AND deleted_at IS NULL
      ), 0)::text AS eaten,
      coalesce((
        SELECT sum(calories_burned)
        FROM exercise_logs
        WHERE user_id = ${userId}::uuid
          AND logged_at >= ${start}
          AND logged_at < ${end}
          AND deleted_at IS NULL
      ), 0)::text AS burned
  `);
  const rows = Array.isArray(result) ? result : (result as { rows?: Array<{ eaten?: string; burned?: string }> }).rows;
  const agg = rows?.[0];
  const eaten = Number(agg?.eaten || 0);
  const burned = Number(agg?.burned || 0);
  const plan = await db.query.dailyPlans.findFirst({
    where: and(eq(dailyPlans.userId, userId), eq(dailyPlans.planDate, isoDate)),
  });
  const budget = plan?.calorieBudget != null ? Number(plan.calorieBudget) : null;
  const net = eaten - burned;
  const remaining = budget != null ? budget - eaten + burned : null;
  return { date: isoDate, eaten, burned, net, budget, remaining, plan };
}

export async function upsertWeight(userId: string, weightKg: number) {
  const db = getDb();
  const loggedAt = bangkokDateString();
  await db.insert(weightLogs).values({
    userId,
    weightKg: String(weightKg),
    loggedAt,
  });
  await db
    .update(userProfiles)
    .set({ currentWeightKg: String(weightKg), updatedAt: new Date() })
    .where(eq(userProfiles.userId, userId));
}
