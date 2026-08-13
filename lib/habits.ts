import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { habitLogs, notificationLogs, userProfiles, users } from "@/lib/db/schema";
import { pushMessage } from "@/lib/line/client";
import { getNotificationPrefsForUsers } from "@/lib/notifications/prefs";
import { shouldRemindIfWindowClose } from "@/lib/nutrition/plan-engine";
import { addHoursToTime, ifEatingHours, type IfProtocol } from "@/lib/nutrition/tdee";
import { hhmmFromTime } from "@/lib/time-hhmm";
import { bangkokDateString, getAppBaseUrl } from "@/lib/utils";

export type HabitType = "water" | "sleep" | "workout";

export async function upsertHabitLog(input: {
  userId: string;
  habitType: HabitType;
  value: number;
  note?: string | null;
  loggedAt?: string;
}) {
  const db = getDb();
  const loggedAt = input.loggedAt || bangkokDateString();
  await db
    .insert(habitLogs)
    .values({
      userId: input.userId,
      habitType: input.habitType,
      value: String(input.value),
      note: input.note ?? null,
      loggedAt,
    })
    .onConflictDoUpdate({
      target: [habitLogs.userId, habitLogs.habitType, habitLogs.loggedAt],
      set: {
        value: String(input.value),
        note: input.note ?? null,
      },
    });
  return { loggedAt };
}

/** Parse commands: /น้ำ 8 | /นอน 7 | /ออกกำลัง 30 วิ่ง */
export function parseHabitCommand(text: string): {
  habitType: HabitType;
  value: number;
  note?: string;
} | null {
  const water = text.match(/^\/น้ำ\s+(\d+(?:\.\d+)?)\s*$/);
  if (water) return { habitType: "water", value: Number(water[1]) };

  const sleep = text.match(/^\/นอน\s+(\d+(?:\.\d+)?)\s*$/);
  if (sleep) return { habitType: "sleep", value: Number(sleep[1]) };

  const workout = text.match(/^\/ออกกำลัง\s+(\d+(?:\.\d+)?)(?:\s+(.+))?$/);
  if (workout) {
    return {
      habitType: "workout",
      value: Number(workout[1]),
      note: workout[2]?.trim() || undefined,
    };
  }
  return null;
}

export function habitConfirmText(habitType: HabitType, value: number, note?: string) {
  if (habitType === "water") return `บันทึกน้ำ ${value} แก้วแล้ว`;
  if (habitType === "sleep") return `บันทึกนอน ${value} ชม. แล้ว`;
  return `บันทึกออกกำลัง ${value} นาที${note ? ` (${note})` : ""} แล้ว`;
}

export async function sendHabitEveningPings() {
  const db = getDb();
  // Prefer notification_preferences.habit_ping_enabled (profile column is legacy mirror)
  const profiles = await db.query.userProfiles.findMany({
    where: eq(userProfiles.onboardingCompleted, true),
  });

  const results: Array<{ userId: string; ok: boolean; error?: string }> = [];
  const today = bangkokDateString();
  const base = getAppBaseUrl();
  const userIds = profiles.map((p) => p.userId);

  if (userIds.length === 0) {
    return { count: 0, results };
  }

  const [prefsByUser, userRows, habitRows] = await Promise.all([
    getNotificationPrefsForUsers(userIds),
    db.select().from(users).where(inArray(users.id, userIds)),
    db
      .select()
      .from(habitLogs)
      .where(and(inArray(habitLogs.userId, userIds), eq(habitLogs.loggedAt, today))),
  ]);

  const usersById = new Map(userRows.map((u) => [u.id, u]));
  const habitsByUser = new Map<string, typeof habitRows>();
  for (const h of habitRows) {
    const list = habitsByUser.get(h.userId) || [];
    list.push(h);
    habitsByUser.set(h.userId, list);
  }

  for (const p of profiles) {
    const prefs = prefsByUser.get(p.userId);
    if (!prefs?.habitPingEnabled) {
      results.push({ userId: p.userId, ok: true, error: "skipped_prefs" });
      continue;
    }

    const user = usersById.get(p.userId);
    if (!user) continue;

    const existing = habitsByUser.get(p.userId) || [];
    const have = new Set(existing.map((h) => h.habitType));
    const missing: string[] = [];
    if (!have.has("water")) missing.push("น้ำ");
    if (!have.has("sleep")) missing.push("นอน");
    if (!have.has("workout")) missing.push("ออกกำลัง");

    const ifStart = hhmmFromTime(p.ifWindowStart);
    const remindIf = shouldRemindIfWindowClose({
      eatingStyle: p.eatingStyle,
      ifProtocol: p.ifProtocol,
      ifWindowStart: ifStart,
    });
    const ifLines: string[] = [];
    if (remindIf) {
      const protocol = (p.ifProtocol as IfProtocol) || "16:8";
      const start = ifStart || "12:00";
      const end = addHoursToTime(start, ifEatingHours(protocol));
      ifLines.push(
        "",
        `IF ${protocol}: หน้าต่างกินจบประมาณ ${end} — ปิดมื้อได้แล้วถ้ายังกินอยู่`,
      );
    }

    const text = [
      "บันทึกนิสัยวันนี้ (FitKub)",
      missing.length
        ? `ยังขาด: ${missing.join(", ")}`
        : "วันนี้บันทึกครบแล้ว — แก้ได้ด้วยคำสั่งด้านล่าง",
      ...ifLines,
      "",
      "ตอบเช่น:",
      "/น้ำ 8",
      "/นอน 7",
      "/ออกกำลัง 30 วิ่ง",
      "",
      `ดูโปรไฟล์: ${base}/liff/profile`,
    ].join("\n");

    try {
      await pushMessage(user.lineUserId, [{ type: "text", text }]);
      await db.insert(notificationLogs).values({
        userId: p.userId,
        type: "habit_evening",
        payload: { date: today, missing, ifRemind: remindIf },
        status: "sent",
      });
      results.push({ userId: p.userId, ok: true });
    } catch (e) {
      await db.insert(notificationLogs).values({
        userId: p.userId,
        type: "habit_evening",
        payload: { date: today, error: e instanceof Error ? e.message : "push failed" },
        status: "failed",
      });
      results.push({
        userId: p.userId,
        ok: false,
        error: e instanceof Error ? e.message : "failed",
      });
    }
  }

  return { count: results.length, results };
}

export async function listHabitLogsForUser(userId: string, days = 14) {
  const db = getDb();
  const end = bangkokDateString();
  const startDate = new Date(`${end}T00:00:00+07:00`);
  startDate.setDate(startDate.getDate() - (days - 1));
  const start = bangkokDateString(startDate);

  return db
    .select()
    .from(habitLogs)
    .where(
      and(eq(habitLogs.userId, userId), gte(habitLogs.loggedAt, start), lte(habitLogs.loggedAt, end)),
    );
}
