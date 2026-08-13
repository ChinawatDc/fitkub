import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { notificationPreferences, userProfiles } from "@/lib/db/schema";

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

function fromRow(row: {
  dailyPlanEnabled: boolean;
  habitPingEnabled: boolean;
  weeklySummaryEnabled: boolean;
  channel: string;
  timezone: string;
}): NotificationPrefs {
  return {
    dailyPlanEnabled: row.dailyPlanEnabled,
    habitPingEnabled: row.habitPingEnabled,
    weeklySummaryEnabled: row.weeklySummaryEnabled,
    channel: row.channel,
    timezone: row.timezone,
  };
}

export async function getNotificationPrefs(userId: string): Promise<NotificationPrefs> {
  const db = getDb();
  const row = await db.query.notificationPreferences.findFirst({
    where: eq(notificationPreferences.userId, userId),
  });
  if (!row) return { ...defaults };
  return fromRow(row);
}

export async function getNotificationPrefsForUsers(
  userIds: string[],
): Promise<Map<string, NotificationPrefs>> {
  const map = new Map<string, NotificationPrefs>();
  for (const id of userIds) map.set(id, { ...defaults });
  if (userIds.length === 0) return map;

  const db = getDb();
  const rows = await db
    .select()
    .from(notificationPreferences)
    .where(inArray(notificationPreferences.userId, userIds));
  for (const row of rows) {
    map.set(row.userId, fromRow(row));
  }
  return map;
}

/** Single writer for habit ping flag — keeps profile + notification_preferences in sync. */
export async function setHabitPingEnabled(userId: string, enabled: boolean) {
  const db = getDb();
  await db
    .update(userProfiles)
    .set({ habitPingEnabled: enabled, updatedAt: new Date() })
    .where(eq(userProfiles.userId, userId));
  await upsertNotificationPrefs(userId, { habitPingEnabled: enabled }, { skipProfileSync: true });
  return enabled;
}

export async function upsertNotificationPrefs(
  userId: string,
  patch: Partial<NotificationPrefs>,
  opts?: { skipProfileSync?: boolean },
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

  if (patch.habitPingEnabled !== undefined && !opts?.skipProfileSync) {
    await db
      .update(userProfiles)
      .set({ habitPingEnabled: patch.habitPingEnabled, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId));
  }

  return getNotificationPrefs(userId);
}
