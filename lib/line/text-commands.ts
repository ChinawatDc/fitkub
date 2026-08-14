import { after } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import {
  habitConfirmText,
  parseHabitCommand,
  upsertHabitLog,
} from "@/lib/habits";
import { isAdminUserId } from "@/lib/admin";
import {
  adminOpenButtonsMessage,
  dmOnboardingButtonsMessage,
  menuQuickReplyMessage,
  pushMessage,
  replyMessage,
} from "@/lib/line/client";
import { setImageIntent } from "@/lib/line/image-intent";
import { runAfterJob } from "@/lib/line/after-log";
import {
  getDayCalorieSummary,
  upsertWeight,
  getTodayPlanForUser,
  getOrCreateTodayPlanForUser,
  toDailyPlanFlex,
} from "@/lib/nutrition/plans";
import { exerciseUploadBlockReason, listActiveGroupsForUser } from "@/lib/tenant";
import { upsertUserByLineId } from "@/lib/users";
import { getAppBaseUrl } from "@/lib/utils";
import { captureException } from "@/lib/sentry";

type LineTextEvent = {
  type: string;
  replyToken?: string;
  source?: { type?: string; userId?: string; groupId?: string; roomId?: string };
  message?: { type?: string; id?: string; text?: string };
};

/** DM slash-commands and free-text onboarding nudge. */
export async function handleTextCommand(event: LineTextEvent) {
  const text = (event.message?.text || "").trim();
  const lineGroupId = event.source?.groupId;
  const lineUserId = event.source?.userId;
  const replyToken = event.replyToken;
  if (!lineUserId || !replyToken) return;

  const isDm = !lineGroupId;

  if (!isDm) {
    if (text.startsWith("/")) {
      await replyMessage(replyToken, [
        {
          type: "text",
          text: "คำสั่งและบันทึกใช้ในแชทส่วนตัวกับบอทเท่านั้น — เพิ่มเพื่อน FitKub แล้วพิมพ์ /เมนู ที่นั่น",
        },
      ]);
    }
    return;
  }

  if (text === "/เมนู" || text === "/ช่วยเหลือ") {
    await replyMessage(replyToken, [menuQuickReplyMessage()]);
    return;
  }

  const user = await upsertUserByLineId({ lineUserId });
  const db = getDb();

  if (text === "/แอดมิน" || text === "/admin") {
    const ok = await isAdminUserId(user.id);
    if (!ok) {
      await replyMessage(replyToken, [
        { type: "text", text: "ไม่มีสิทธิ์แอดมิน" },
      ]);
      return;
    }
    await replyMessage(replyToken, [adminOpenButtonsMessage()]);
    return;
  }

  if (text === "/ออกกำลังรูป") {
    const groups = await listActiveGroupsForUser(user.id);
    const g = groups[0];
    if (g) {
      const exerciseBlocked = exerciseUploadBlockReason(g);
      if (exerciseBlocked) {
        await replyMessage(replyToken, [{ type: "text", text: exerciseBlocked }]);
        return;
      }
    }
    await setImageIntent(user.id, "exercise");
    await replyMessage(replyToken, [
      {
        type: "text",
        text: [
          "โหมดออกกำลังเปิด 15 นาที",
          "ส่งรูปหน้าจอเครื่องวิ่ง / นาฬิกา / แอป ในแชทนี้ได้เลย",
          `หรืออัปโหลดในแอป: ${getAppBaseUrl()}/liff/exercise`,
        ].join("\n"),
      },
    ]);
    return;
  }

  if (text === "/แผน" || text === "แผนวันนี้") {
    const existing = await getTodayPlanForUser(user.id);
    if (existing) {
      await replyMessage(replyToken, [toDailyPlanFlex(existing)]);
      return;
    }

    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });
    if (!profile?.onboardingCompleted) {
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

    await replyMessage(replyToken, [
      { type: "text", text: "กำลังสร้างแผนวันนี้… ส่งให้ในแชทนี้สักครู่" },
    ]);
    after(async () => {
      await runAfterJob("plan", user.id, async () => {
        try {
          const plan = await getOrCreateTodayPlanForUser(user.id);
          if (!plan) {
            await pushMessage(lineUserId, [
              {
                type: "text",
                text: [
                  "สร้างแผนวันนี้ไม่สำเร็จ — ตรวจโปรไฟล์แล้วลอง /แผน อีกครั้ง",
                  `เปิด: ${getAppBaseUrl()}/liff/onboarding`,
                ].join("\n"),
              },
            ]);
            return;
          }
          await pushMessage(lineUserId, [toDailyPlanFlex(plan)]);
        } catch (e) {
          console.error("/แผน after() failed", e instanceof Error ? e.message : e);
          await captureException(e, { route: "line.plan.after" });
          try {
            await pushMessage(lineUserId, [
              { type: "text", text: "สร้างแผนไม่สำเร็จ — ลองพิมพ์ /แผน อีกครั้ง" },
            ]);
          } catch {
            /* ignore */
          }
          throw e;
        }
      });
    });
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
    const summary = await getDayCalorieSummary(user.id);
    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });
    const budget =
      summary.budget != null ? String(Math.round(summary.budget)) : "—";
    const remaining =
      summary.remaining != null ? String(Math.round(summary.remaining)) : "—";
    await replyMessage(replyToken, [
      {
        type: "text",
        text: [
          `สรุปวันนี้`,
          `กิน ~${Math.round(summary.eaten)} kcal`,
          `เผา ~${Math.round(summary.burned)} kcal`,
          `net ~${Math.round(summary.net)} kcal`,
          `แคลอรี/วัน: ${budget} kcal · เหลือ ≈ ${remaining}`,
          profile?.onboardingCompleted ? "" : "(ยังไม่ onboard — แคลอรี/วันอาจยังไม่มี)",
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
          "/ออกกำลังรูป",
          "/สรุปวันนี้",
        ].join("\n"),
      },
    ]);
    return;
  }

  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, user.id),
  });
  if (!profile?.onboardingCompleted) {
    await replyMessage(replyToken, [dmOnboardingButtonsMessage()]);
  }
}
