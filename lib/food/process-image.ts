import { eq } from "drizzle-orm";
import { analyzeFoodImage } from "@/lib/ai/food-vision";
import { getDb } from "@/lib/db/client";
import { foodLogs, notificationLogs } from "@/lib/db/schema";
import { mealTypeFromLocalTime } from "@/lib/food/meal-from-time";
import { foodAnalysisFlexMessage, pushMessage } from "@/lib/line/client";
import { foodImageKey, getPresignedGetUrl, uploadPrivateObject } from "@/lib/r2/client";
import { getAppBaseUrl } from "@/lib/utils";

/** LINE Flex hero fetch window — keep short; Flex is pushed immediately after analysis. */
const PRESIGN_TTL_SEC = 3600;

export async function processFoodImageJob(input: {
  foodLogId: string;
  lineGroupId?: string | null;
  lineUserId: string;
  imageBytes: Buffer;
  contentType?: string;
  replyMode?: "group_and_dm" | "dm_only";
}) {
  const replyMode = input.replyMode ?? (input.lineGroupId ? "group_and_dm" : "dm_only");
  const db = getDb();
  const log = await db.query.foodLogs.findFirst({
    where: eq(foodLogs.id, input.foodLogId),
  });
  if (!log) return;

  const key = foodImageKey(log.userId, log.id, "jpg");
  await uploadPrivateObject(key, input.imageBytes, input.contentType || "image/jpeg");

  await db
    .update(foodLogs)
    .set({ imageR2Key: key })
    .where(eq(foodLogs.id, log.id));

  let imageUrl: string | undefined;
  try {
    imageUrl = await getPresignedGetUrl(key, PRESIGN_TTL_SEC);
  } catch (e) {
    console.error("presign food image failed", e instanceof Error ? e.message : e);
  }

  const mediaType =
    input.contentType === "image/png"
      ? "image/png"
      : input.contentType === "image/webp"
        ? "image/webp"
        : input.contentType === "image/gif"
          ? "image/gif"
          : "image/jpeg";

  const editUrl = `${getAppBaseUrl()}/liff/food/${log.id}/edit`;

  try {
    const { parsed, raw } = await analyzeFoodImage(input.imageBytes, mediaType);
    const mealType = mealTypeFromLocalTime(log.loggedAt ?? new Date());
    await db
      .update(foodLogs)
      .set({
        foodName: parsed.food_name,
        mealType,
        calories: String(parsed.estimated_calories),
        proteinG: String(parsed.protein_g),
        carbsG: String(parsed.carbs_g),
        fatG: String(parsed.fat_g),
        aiRawResponse: raw,
      })
      .where(eq(foodLogs.id, log.id));

    const flex = foodAnalysisFlexMessage({
      foodName: parsed.food_name,
      mealType,
      calories: parsed.estimated_calories,
      proteinG: parsed.protein_g,
      carbsG: parsed.carbs_g,
      fatG: parsed.fat_g,
      confidence: parsed.confidence,
      notes: parsed.notes,
      editUrl,
      imageUrl,
    });

    let dmOk = false;
    try {
      await pushMessage(input.lineUserId, [flex]);
      dmOk = true;
    } catch (e) {
      console.error("food dm push failed", e instanceof Error ? e.message : e);
      try {
        await pushMessage(input.lineUserId, [
          {
            type: "text",
            text: [
              "วิเคราะห์มื้อสำเร็จแล้ว แต่ส่งสรุปในแชทส่วนตัวไม่สำเร็จ",
              "ลองเปิดแชทกับบอทแล้วส่งรูปใหม่อีกครั้ง",
              `หรือแก้ค่าในแอป: ${editUrl}`,
            ].join("\n"),
          },
        ]);
      } catch {
        /* ignore secondary push */
      }
    }

    if (replyMode === "group_and_dm" && input.lineGroupId) {
      await pushMessage(input.lineGroupId, [
        {
          type: "text",
          text: dmOk
            ? [
                `บันทึกมื้อแล้ว (~${Math.round(parsed.estimated_calories)} kcal โดยประมาณ)`,
                "รายละเอียดส่งในแชทส่วนตัวกับบอทแล้ว",
                `แก้ค่า: ${editUrl}`,
              ].join("\n")
            : [
                `บันทึกมื้อแล้ว (~${Math.round(parsed.estimated_calories)} kcal โดยประมาณ)`,
                "ส่งรายละเอียดในแชทส่วนตัวไม่สำเร็จ — เปิดแชทกับบอทแล้วลองส่งรูปใหม่",
                `หรือแก้ค่าในแอป: ${editUrl}`,
              ].join("\n"),
        },
      ]);
    }

    await db.insert(notificationLogs).values({
      userId: log.userId,
      groupId: log.groupId,
      type: "food_analyzed",
      payload: {
        foodLogId: log.id,
        calories: parsed.estimated_calories,
        channel: "line_1to1",
        replyMode,
        dmOk,
      },
      status: dmOk ? "sent" : "failed",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "analysis failed";
    if (replyMode === "group_and_dm" && input.lineGroupId) {
      try {
        await pushMessage(input.lineGroupId, [
          {
            type: "text",
            text: `วิเคราะห์รูปไม่สำเร็จ: ${msg}\nลองส่งรูปใหม่หรือแก้ด้วยมือทีหลังได้`,
          },
        ]);
      } catch {
        /* ignore */
      }
    }
    try {
      await pushMessage(input.lineUserId, [
        {
          type: "text",
          text: `วิเคราะห์รูปไม่สำเร็จ: ${msg}\nลองส่งรูปใหม่อีกครั้ง`,
        },
      ]);
    } catch {
      /* ignore */
    }
    await db.insert(notificationLogs).values({
      userId: log.userId,
      groupId: log.groupId,
      type: "food_analyzed",
      payload: { foodLogId: log.id, error: msg, channel: replyMode },
      status: "failed",
    });
  }
}
