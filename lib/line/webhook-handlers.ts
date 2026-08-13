import { and, eq, lt } from "drizzle-orm";
import { after } from "next/server";
import { getDb } from "@/lib/db/client";
import { dailyPlans, foodLogs, lineGroups, userProfiles } from "@/lib/db/schema";
import { processFoodImageJob } from "@/lib/food/process-image";
import {
  habitConfirmText,
  parseHabitCommand,
  upsertHabitLog,
} from "@/lib/habits";
import {
  dmOnboardingButtonsMessage,
  downloadMessageContent,
  getGroupSummary,
  leaveGroup,
  menuButtonsMessage,
  pushMessage,
  replyMessage,
  verifyButtonsMessage,
  welcomeMemberButtonsMessage,
} from "@/lib/line/client";
import {
  sumCaloriesToday,
  upsertWeight,
  getOrCreateTodayPlanForUser,
  toDailyPlanFlex,
} from "@/lib/nutrition/plans";
import { entitlementBlockReason } from "@/lib/tenant";
import { upsertUserByLineId } from "@/lib/users";
import { bangkokDateString, getAppBaseUrl } from "@/lib/utils";
import { captureException } from "@/lib/sentry";
import { trackEvent } from "@/lib/analytics";

type LineEvent = {
  type: string;
  replyToken?: string;
  source?: { type?: string; userId?: string; groupId?: string; roomId?: string };
  message?: { type?: string; id?: string; text?: string };
  joined?: { members?: Array<{ type?: string; userId?: string }> };
  timestamp?: number;
};

export async function handleLineEvents(events: LineEvent[]) {
  for (const event of events) {
    try {
      await handleOne(event);
    } catch (e) {
      console.error("LINE event error", event.type, e instanceof Error ? e.message : e);
      await captureException(e, { route: `line.event.${event.type}` });
    }
  }
}

async function handleOne(event: LineEvent) {
  console.info("line.event", {
    type: event.type,
    messageType: event.message?.type ?? null,
    hasGroup: Boolean(event.source?.groupId),
  });

  if (event.type === "join") {
    await handleJoin(event);
    return;
  }
  if (event.type === "leave") {
    await handleLeave(event);
    return;
  }
  if (event.type === "memberJoined") {
    await handleMemberJoined(event);
    return;
  }
  if (event.type === "follow") {
    await handleFollow(event);
    return;
  }
  if (event.type === "message" && event.message?.type === "image") {
    await handleImage(event);
    return;
  }
  if (event.type === "message" && event.message?.type === "text") {
    await handleText(event);
  }
}

async function safeNotifyGroup(groupId: string, replyToken: string | undefined, text: string) {
  try {
    if (replyToken) {
      await replyMessage(replyToken, [{ type: "text", text }]);
      return;
    }
    await pushMessage(groupId, [{ type: "text", text }]);
  } catch (e) {
    console.error("safeNotifyGroup failed", e instanceof Error ? e.message : e);
  }
}

async function handleJoin(event: LineEvent) {
  const groupId = event.source?.groupId;
  if (!groupId) return;

  try {
    let groupName: string | null = null;
    try {
      const summary = await getGroupSummary(groupId);
      groupName = summary.groupName;
    } catch {
      /* ignore */
    }

    const db = getDb();
    const expires = new Date(Date.now() + 15 * 60 * 1000);
    const existing = await db.query.lineGroups.findFirst({
      where: eq(lineGroups.lineGroupId, groupId),
    });

    let dbGroupId: string;
    if (existing) {
      const [updated] = await db
        .update(lineGroups)
        .set({
          status: "pending_verification",
          groupName,
          invitedByLineUserId: event.source?.userId ?? null,
          verificationExpiresAt: expires,
          verifiedAt: null,
        })
        .where(eq(lineGroups.id, existing.id))
        .returning();
      dbGroupId = updated.id;
    } else {
      const [created] = await db
        .insert(lineGroups)
        .values({
          lineGroupId: groupId,
          groupName,
          status: "pending_verification",
          invitedByLineUserId: event.source?.userId ?? null,
          verificationExpiresAt: expires,
        })
        .returning();
      dbGroupId = created.id;
    }

    const verifyUrl = `${getAppBaseUrl()}/liff/verify?group_id=${dbGroupId}`;
    const msg = verifyButtonsMessage(
      "สวัสดีจาก FitKub!\nกรุณายืนยันกลุ่มภายใน 15 นาที มิฉะนั้นบอทจะออกจากกลุ่มอัตโนมัติ",
      verifyUrl,
    );
    if (event.replyToken) {
      await replyMessage(event.replyToken, [msg]);
    } else {
      await pushMessage(groupId, [msg]);
    }
  } catch (e) {
    console.error("handleJoin failed", e instanceof Error ? e.message : e);
    await safeNotifyGroup(
      groupId,
      event.replyToken,
      "FitKub เข้ากลุ่มแล้ว แต่ตั้งค่ายังไม่สำเร็จ (ตรวจ webhook / DATABASE_URL / LINE token บนเซิร์ฟเวอร์)",
    );
  }
}

async function handleLeave(event: LineEvent) {
  const groupId = event.source?.groupId;
  if (!groupId) return;
  const db = getDb();
  await db
    .update(lineGroups)
    .set({ status: "left" })
    .where(eq(lineGroups.lineGroupId, groupId));
}

async function handleMemberJoined(event: LineEvent) {
  const groupId = event.source?.groupId;
  if (!groupId) return;

  const db = getDb();
  const group = await db.query.lineGroups.findFirst({
    where: eq(lineGroups.lineGroupId, groupId),
  });
  if (!group || group.status !== "active") return;

  const msg = welcomeMemberButtonsMessage();
  if (event.replyToken) {
    await replyMessage(event.replyToken, [msg]);
  } else {
    await pushMessage(groupId, [msg]);
  }
}

async function handleFollow(event: LineEvent) {
  const lineUserId = event.source?.userId;
  if (!lineUserId) return;
  await upsertUserByLineId({ lineUserId });
  const msg = dmOnboardingButtonsMessage();
  if (event.replyToken) {
    await replyMessage(event.replyToken, [msg]);
  } else {
    await pushMessage(lineUserId, [msg]);
  }
}

async function requireActiveGroup(lineGroupId: string) {
  const db = getDb();
  const group = await db.query.lineGroups.findFirst({
    where: eq(lineGroups.lineGroupId, lineGroupId),
  });
  if (!group || group.status !== "active") return null;
  return group;
}

async function handleImage(event: LineEvent) {
  const lineGroupId = event.source?.groupId;
  const lineUserId = event.source?.userId;
  const messageId = event.message?.id;
  const replyToken = event.replyToken;
  if (!lineUserId || !messageId) return;

  // 1:1 image — not supported this round
  if (!lineGroupId) {
    if (replyToken) {
      await replyMessage(replyToken, [
        {
          type: "text",
          text: "ส่งรูปอาหารในกลุ่ม FitKub ที่ active นะ — ผลละเอียดจะส่งกลับมาในแชทส่วนตัวนี้",
        },
      ]);
    }
    return;
  }

  const group = await requireActiveGroup(lineGroupId);
  if (!group) {
    if (replyToken) {
      await replyMessage(replyToken, [
        { type: "text", text: "กลุ่มนี้ยังไม่ยืนยัน หรือบอทไม่พร้อมรับรูป" },
      ]);
    }
    return;
  }

  const blocked = await entitlementBlockReason(group.id);
  if (blocked) {
    if (replyToken) {
      await replyMessage(replyToken, [{ type: "text", text: blocked }]);
    }
    return;
  }

  if (replyToken) {
    await replyMessage(replyToken, [
      {
        type: "text",
        text: "กำลังวิเคราะห์รูป… รายละเอียดจะส่งในแชทส่วนตัวกับบอท",
      },
    ]);
  }

  const user = await upsertUserByLineId({ lineUserId });
  const db = getDb();
  const [log] = await db
    .insert(foodLogs)
    .values({
      userId: user.id,
      groupId: group.id,
      source: "line_image",
    })
    .returning();

  after(async () => {
    try {
      const bytes = await downloadMessageContent(messageId);
      await processFoodImageJob({
        foodLogId: log.id,
        lineGroupId,
        lineUserId,
        imageBytes: bytes,
      });
      await trackEvent("food_logged", { userId: user.id, groupId: group.id });
    } catch (e) {
      console.error("food image after() failed", e instanceof Error ? e.message : e);
      await captureException(e, { route: "line.image.after" });
      try {
        await pushMessage(lineGroupId, [
          {
            type: "text",
            text: "วิเคราะห์รูปไม่สำเร็จ — ลองส่งรูปใหม่อีกครั้ง",
          },
        ]);
      } catch {
        /* ignore */
      }
    }
  });
}

async function handleText(event: LineEvent) {
  const text = (event.message?.text || "").trim();
  const lineGroupId = event.source?.groupId;
  const lineUserId = event.source?.userId;
  const replyToken = event.replyToken;
  if (!lineUserId || !replyToken) return;

  const isDm = !lineGroupId;

  if (text === "/เมนู" || text === "/ช่วยเหลือ") {
    await replyMessage(replyToken, [menuButtonsMessage()]);
    return;
  }

  if (lineGroupId) {
    const group = await requireActiveGroup(lineGroupId);
    if (!group) {
      await replyMessage(replyToken, [
        {
          type: "text",
          text: "กลุ่มยังไม่ active — กดยืนยันผ่านลิงก์ LIFF ก่อน หรือพิมพ์ /เมนู",
        },
      ]);
      return;
    }
  }

  const user = await upsertUserByLineId({ lineUserId });

  if (text === "/แผน" || text === "แผนวันนี้") {
    const plan = await getOrCreateTodayPlanForUser(user.id);
    if (!plan) {
      await replyMessage(replyToken, [
        {
          type: "text",
          text: [
            "ยังสร้างแผนวันนี้ไม่ได้ — ตั้งโปรไฟล์ให้ครบก่อนนะ",
            `เปิด: ${getAppBaseUrl()}/liff/onboarding`,
          ].join("\n"),
        },
      ]);
      return;
    }
    await replyMessage(replyToken, [toDailyPlanFlex(plan)]);
    return;
  }

  const weightMatch = text.match(/^\/น้ำหนัก\s+(\d+(?:\.\d+)?)\s*$/);
  if (weightMatch) {
    const kg = Number(weightMatch[1]);
    await upsertWeight(user.id, kg);
    await replyMessage(replyToken, [
      { type: "text", text: `บันทึกน้ำหนัก ${kg} kg แล้ว` },
    ]);
    return;
  }

  const habitCmd = parseHabitCommand(text);
  if (habitCmd) {
    await upsertHabitLog({
      userId: user.id,
      habitType: habitCmd.habitType,
      value: habitCmd.value,
      note: habitCmd.note,
    });
    await replyMessage(replyToken, [
      {
        type: "text",
        text: habitConfirmText(habitCmd.habitType, habitCmd.value, habitCmd.note),
      },
    ]);
    return;
  }

  if (text === "/สรุปวันนี้") {
    const calories = await sumCaloriesToday(user.id);
    const db = getDb();
    const plan = await db.query.dailyPlans.findFirst({
      where: and(eq(dailyPlans.userId, user.id), eq(dailyPlans.planDate, bangkokDateString())),
    });
    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });
    const budget = plan?.calorieBudget || "—";
    await replyMessage(replyToken, [
      {
        type: "text",
        text: [
          `สรุปวันนี้`,
          `กินไปแล้ว ~${Math.round(calories)} kcal`,
          `งบ: ${budget} kcal`,
          profile?.onboardingCompleted ? "" : "(ยังไม่ onboard — งบอาจยังไม่มี)",
          `ดูรายละเอียด: ${getAppBaseUrl()}/liff/dashboard`,
          `ประวัติแผน: ${getAppBaseUrl()}/liff/plans`,
          `แผนมื้อ: พิมพ์ /แผน`,
          `เมนู: พิมพ์ /เมนู`,
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ]);
    return;
  }

  if (text.startsWith("/")) {
    await replyMessage(replyToken, [
      {
        type: "text",
        text: [
          "คำสั่งที่ใช้ได้:",
          "/เมนู",
          "/ช่วยเหลือ",
          "/แผน",
          "/น้ำหนัก 65.5",
          "/น้ำ 8",
          "/นอน 7",
          "/ออกกำลัง 30",
          "/สรุปวันนี้",
          isDm ? "" : "(แนะนำตั้งโปรไฟล์และดูแผนในแชทส่วนตัวกับบอท)",
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ]);
    return;
  }

  // First free-text DM → nudge onboarding
  if (isDm) {
    const db = getDb();
    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });
    if (!profile?.onboardingCompleted) {
      await replyMessage(replyToken, [dmOnboardingButtonsMessage()]);
    }
  }
}

export async function expireUnverifiedGroups() {
  const db = getDb();
  const now = new Date();
  const expired = await db.query.lineGroups.findMany({
    where: and(
      eq(lineGroups.status, "pending_verification"),
      lt(lineGroups.verificationExpiresAt, now),
    ),
  });

  let left = 0;
  for (const g of expired) {
    try {
      await leaveGroup(g.lineGroupId);
    } catch (e) {
      console.error("leaveGroup failed", g.lineGroupId, e);
    }
    await db
      .update(lineGroups)
      .set({ status: "rejected" })
      .where(eq(lineGroups.id, g.id));
    left += 1;
  }
  return { expired: expired.length, left };
}
