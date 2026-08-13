import { and, asc, eq, gte, isNull, lt, lte, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import {
  dailyPlans,
  foodLogs,
  habitLogs,
  notificationLogs,
  userProfiles,
  users,
  weeklySummaries,
  weightLogs,
} from "@/lib/db/schema";
import { pushMessage } from "@/lib/line/client";
import { getNotificationPrefs, getNotificationPrefsForUsers } from "@/lib/notifications/prefs";
import { bangkokDateString, getAppBaseUrl } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

function addDaysIso(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00+07:00`);
  d.setDate(d.getDate() + days);
  return bangkokDateString(d);
}

/** Bangkok week: Monday–Sunday; for a given date return Mon and Sun ISO. */
export function bangkokWeekBounds(around = new Date()) {
  const today = bangkokDateString(around);
  const d = new Date(`${today}T12:00:00+07:00`);
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const toMon = day === 0 ? -6 : 1 - day;
  const weekStart = addDaysIso(today, toMon);
  const weekEnd = addDaysIso(weekStart, 6);
  return { weekStart, weekEnd };
}

export function isBangkokSunday(d = new Date()) {
  const today = bangkokDateString(d);
  return new Date(`${today}T12:00:00+07:00`).getDay() === 0;
}

export async function generateAndPushWeeklySummaryForUser(
  userId: string,
  force = false,
  prefsOverride?: Awaited<ReturnType<typeof getNotificationPrefs>>,
) {
  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, userId),
  });
  if (!user || !profile?.onboardingCompleted) return null;

  const prefs = prefsOverride ?? (await getNotificationPrefs(userId));
  if (!prefs.weeklySummaryEnabled) {
    return { skipped: true as const, reason: "prefs_disabled" };
  }

  const { weekStart, weekEnd } = bangkokWeekBounds();
  if (!force) {
    const existing = await db.query.weeklySummaries.findFirst({
      where: and(eq(weeklySummaries.userId, userId), eq(weeklySummaries.weekStart, weekStart)),
    });
    if (existing) return { skipped: true as const, weekStart };
  }

  const weekStartDt = new Date(`${weekStart}T00:00:00+07:00`);
  const weekEndExclusive = new Date(`${addDaysIso(weekEnd, 1)}T00:00:00+07:00`);

  const calRows = await db
    .select({
      total: sql<string>`coalesce(sum(${foodLogs.calories}), 0)`,
      meals: sql<string>`count(*)`,
      confirmed: sql<string>`coalesce(sum(case when ${foodLogs.isConfirmed} then 1 else 0 end), 0)`,
    })
    .from(foodLogs)
    .where(
      and(
        eq(foodLogs.userId, userId),
        gte(foodLogs.loggedAt, weekStartDt),
        lt(foodLogs.loggedAt, weekEndExclusive),
        isNull(foodLogs.deletedAt),
      ),
    );

  const totalCal = Number(calRows[0]?.total || 0);
  const meals = Number(calRows[0]?.meals || 0);
  const confirmed = Number(calRows[0]?.confirmed || 0);
  const avgCal = meals > 0 ? Math.round(totalCal / 7) : 0;

  const plans = await db.query.dailyPlans.findMany({
    where: and(
      eq(dailyPlans.userId, userId),
      gte(dailyPlans.planDate, weekStart),
      lte(dailyPlans.planDate, weekEnd),
    ),
  });
  const budgets = plans
    .map((p) => Number(p.calorieBudget || 0))
    .filter((n) => n > 0);
  const avgBudget =
    budgets.length > 0 ? Math.round(budgets.reduce((a, b) => a + b, 0) / budgets.length) : null;

  const weights = await db
    .select()
    .from(weightLogs)
    .where(
      and(
        eq(weightLogs.userId, userId),
        gte(weightLogs.loggedAt, weekStart),
        lte(weightLogs.loggedAt, weekEnd),
      ),
    )
    .orderBy(asc(weightLogs.loggedAt));
  const wFirst = weights[0]?.weightKg;
  const wLast = weights[weights.length - 1]?.weightKg;

  const habits = await db
    .select()
    .from(habitLogs)
    .where(
      and(
        eq(habitLogs.userId, userId),
        gte(habitLogs.loggedAt, weekStart),
        lte(habitLogs.loggedAt, weekEnd),
      ),
    );
  const habitDays = new Set(habits.map((h) => h.loggedAt)).size;

  const name = user.displayName || "คุณ";
  const summary = [
    `สรุปสัปดาห์ FitKub (${weekStart} → ${weekEnd})`,
    `สวัสดี ${name}`,
    `แคลอรีเฉลี่ย ~${avgCal} kcal/วัน${avgBudget != null ? ` (แคลอรี/วัน ~${avgBudget})` : ""}`,
    `มื้อที่บันทึก: ${meals} · ยืนยันแล้ว ${confirmed}`,
    wFirst && wLast
      ? `น้ำหนัก: ${wFirst} → ${wLast} kg`
      : "น้ำหนัก: ยังไม่มีบันทึกสัปดาห์นี้",
    `วันที่ตอบ habit: ${habitDays}/7`,
    "",
    `รายละเอียด: ${getAppBaseUrl()}/liff/dashboard`,
  ].join("\n");

  const payload = {
    avgCal,
    avgBudget,
    meals,
    confirmed,
    weightFirst: wFirst ?? null,
    weightLast: wLast ?? null,
    habitDays,
  };

  await db
    .insert(weeklySummaries)
    .values({
      userId,
      weekStart,
      weekEnd,
      summaryText: summary,
      payload,
    })
    .onConflictDoUpdate({
      target: [weeklySummaries.userId, weeklySummaries.weekStart],
      set: { summaryText: summary, payload, weekEnd },
    });

  try {
    await pushMessage(user.lineUserId, [{ type: "text", text: summary }]);
    await db.insert(notificationLogs).values({
      userId,
      type: "weekly_summary",
      payload: { weekStart, weekEnd },
      status: "sent",
    });
    await trackEvent("weekly_summary_sent", { userId });
  } catch (e) {
    await db.insert(notificationLogs).values({
      userId,
      type: "weekly_summary",
      payload: { weekStart, error: e instanceof Error ? e.message : "push failed" },
      status: "failed",
    });
    throw e;
  }

  return { weekStart, weekEnd, summary };
}

export async function runWeeklySummaries(opts?: { force?: boolean; onlyIfSunday?: boolean }) {
  if (opts?.onlyIfSunday !== false && !isBangkokSunday() && !opts?.force) {
    return { skipped: true as const, reason: "not_sunday" };
  }

  const db = getDb();
  const profiles = await db.query.userProfiles.findMany({
    where: eq(userProfiles.onboardingCompleted, true),
  });
  const prefsByUser = await getNotificationPrefsForUsers(profiles.map((p) => p.userId));
  const results: Array<{ userId: string; ok: boolean; error?: string }> = [];
  for (const p of profiles) {
    try {
      await generateAndPushWeeklySummaryForUser(p.userId, opts?.force, prefsByUser.get(p.userId));
      results.push({ userId: p.userId, ok: true });
    } catch (e) {
      results.push({
        userId: p.userId,
        ok: false,
        error: e instanceof Error ? e.message : "failed",
      });
    }
  }
  return { skipped: false as const, count: results.length, results };
}
