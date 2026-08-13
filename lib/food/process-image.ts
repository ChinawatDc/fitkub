import { eq } from "drizzle-orm";
import { analyzeFoodImage } from "@/lib/ai/food-vision";
import { getDb } from "@/lib/db/client";
import { foodLogs, notificationLogs } from "@/lib/db/schema";
import { foodAnalysisFlexMessage, pushMessage } from "@/lib/line/client";
import { foodImageKey, uploadPrivateObject } from "@/lib/r2/client";
import { getAppBaseUrl } from "@/lib/utils";

export async function processFoodImageJob(input: {
  foodLogId: string;
  lineUserId: string;
  imageBytes: Buffer;
  contentType?: string;
}) {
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

  const mediaType =
    input.contentType === "image/png"
      ? "image/png"
      : input.contentType === "image/webp"
        ? "image/webp"
        : input.contentType === "image/gif"
          ? "image/gif"
          : "image/jpeg";

  try {
    const { parsed, raw } = await analyzeFoodImage(input.imageBytes, mediaType);
    await db
      .update(foodLogs)
      .set({
        foodName: parsed.food_name,
        mealType: parsed.meal_type_guess,
        calories: String(parsed.estimated_calories),
        proteinG: String(parsed.protein_g),
        carbsG: String(parsed.carbs_g),
        fatG: String(parsed.fat_g),
        aiRawResponse: raw,
      })
      .where(eq(foodLogs.id, log.id));

    const editUrl = `${getAppBaseUrl()}/liff/food/${log.id}/edit`;
    await pushMessage(input.lineUserId, [
      foodAnalysisFlexMessage({
        foodName: parsed.food_name,
        mealType: parsed.meal_type_guess,
        calories: parsed.estimated_calories,
        proteinG: parsed.protein_g,
        carbsG: parsed.carbs_g,
        fatG: parsed.fat_g,
        confidence: parsed.confidence,
        notes: parsed.notes,
        editUrl,
      }),
    ]);
    await db.insert(notificationLogs).values({
      userId: log.userId,
      groupId: log.groupId,
      type: "food_analyzed",
      payload: { foodLogId: log.id, calories: parsed.estimated_calories },
      status: "sent",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "analysis failed";
    await pushMessage(input.lineUserId, [
      {
        type: "text",
        text: `วิเคราะห์รูปไม่สำเร็จ: ${msg}\nลองส่งรูปใหม่หรือแก้ด้วยมือทีหลังได้`,
      },
    ]);
    await db.insert(notificationLogs).values({
      userId: log.userId,
      groupId: log.groupId,
      type: "food_analyzed",
      payload: { foodLogId: log.id, error: msg },
      status: "failed",
    });
  }
}
