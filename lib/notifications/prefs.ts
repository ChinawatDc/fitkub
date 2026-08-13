import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { notificationPreferences } from "@/lib/db/schema";

export type NotificationPrefs = {
  dailyPlanEnabled: boolean;
  habitPingEnabled: boolean;
  weeklySummaryEnabled: boolean;
  channel: string;
  timezone: string;
};

const defaults: NotificationPrefs = {
  dailyPlanEnabled: true,
  habitPingEnabled: true,
  weeklySummaryEnabled: true,
  channel: "line_1to1",
  timezone: "Asia/Bangkok",
};

export async function getNotificationPrefs(userId: string): Promise<NotificationPrefs> {
  const db = getDb();
  const row = await db.query.notificationPreferences.findFirst({
    where: eq(notificationPreferences.userId, userId),
  });
  if (!row) return { ...defaults };
  return {
    dailyPlanEnabled: row.dailyPlanEnabled,
    habitPingEnabled: row.habitPingEnabled,
    weeklySummaryEnabled: row.weeklySummaryEnabled,
    channel: row.channel,
    timezone: row.timezone,
  };
}

export async function upsertNotificationPrefs(
  userId: string,
  patch: Partial<NotificationPrefs>,
) {
  const db = getDb();
  const current = await getNotificationPrefs(userId);
  const next = {
    dailyPlanEnabled: patch.dailyPlanEnabled ?? current.dailyPlanEnabled,
    habitPingEnabled: patch.habitPingEnabled ?? current.habitPingEnabled,
    weeklySummaryEnabled: patch.weeklySummaryEnabled ?? current.weeklySummaryEnabled,
    channel: patch.channel ?? current.channel,
    timezone: patch.timezone ?? current.timezone,
    updatedAt: new Date(),
  };
  await db
    .insert(notificationPreferences)
    .values({ userId, ...next })
    .onConflictDoUpdate({
      target: [notificationPreferences.userId],
      set: next,
    });
  return getNotificationPrefs(userId);
}
