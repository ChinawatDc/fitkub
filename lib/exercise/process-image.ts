import { eq } from "drizzle-orm";
import { analyzeExerciseImage } from "@/lib/ai/exercise-vision";
import { getDb } from "@/lib/db/client";
import { exerciseLogs, notificationLogs } from "@/lib/db/schema";
import { exerciseAnalysisFlexMessage, pushMessage } from "@/lib/line/client";
import { exerciseImageKey, getPresignedGetUrl, uploadPrivateObject } from "@/lib/r2/client";
import { getAppBaseUrl } from "@/lib/utils";

/** LINE Flex hero fetch window — keep short; Flex is pushed immediately after analysis. */
const PRESIGN_TTL_SEC = 3600;

export async function processExerciseImageJob(input: {
  exerciseLogId: string;
  lineUserId: string;
  imageBytes: Buffer;
  contentType?: string;
  notifyLine?: boolean;
}) {
  const notifyLine = input.notifyLine !== false;
  const db = getDb();
  const log = await db.query.exerciseLogs.findFirst({
    where: eq(exerciseLogs.id, input.exerciseLogId),
  });
  if (!log) return;

  const key = exerciseImageKey(log.userId, log.id, "jpg");
  await uploadPrivateObject(key, input.imageBytes, input.contentType || "image/jpeg");
  await db.update(exerciseLogs).set({ imageR2Key: key }).where(eq(exerciseLogs.id, log.id));

  let imageUrl: string | undefined;
  try {
    imageUrl = await getPresignedGetUrl(key, PRESIGN_TTL_SEC);
  } catch (e) {
    console.error("presign exercise image failed", e instanceof Error ? e.message : e);
  }

  const mediaType =
    input.contentType === "image/png"
      ? "image/png"
      : input.contentType === "image/webp"
        ? "image/webp"
        : input.contentType === "image/gif"
          ? "image/gif"
          : "image/jpeg";

  const editUrl = `${getAppBaseUrl()}/liff/exercise/${log.id}/edit`;

  try {
    const { parsed, raw } = await analyzeExerciseImage(input.imageBytes, mediaType);
    await db
      .update(exerciseLogs)
      .set({
        activityType: parsed.activity_type,
        activityName: parsed.activity_name,
        durationMin: parsed.duration_min != null ? String(parsed.duration_min) : null,
        distanceKm: parsed.distance_km != null ? String(parsed.distance_km) : null,
        caloriesBurned: String(parsed.calories_burned),
        aiRawResponse: raw,
      })
      .where(eq(exerciseLogs.id, log.id));

    let dmOk = !notifyLine;
    if (notifyLine) {
      const flex = exerciseAnalysisFlexMessage({
        activityName: parsed.activity_name,
        activityType: parsed.activity_type,
        durationMin: parsed.duration_min,
        distanceKm: parsed.distance_km,
        caloriesBurned: parsed.calories_burned,
        confidence: parsed.confidence,
        notes: parsed.notes,
        editUrl,
        imageUrl,
      });
      try {
        await pushMessage(input.lineUserId, [flex]);
        dmOk = true;
      } catch (e) {
        console.error("exercise dm push failed", e instanceof Error ? e.message : e);
        try {
          await pushMessage(input.lineUserId, [
            {
              type: "text",
              text: [
                "วิเคราะห์ออกกำลังสำเร็จแล้ว แต่ส่งสรุปในแชทส่วนตัวไม่สำเร็จ",
                "ลองเปิดแชทกับบอทแล้วส่งรูปใหม่อีกครั้ง",
                `หรือแก้ค่าในแอป: ${editUrl}`,
              ].join("\n"),
            },
          ]);
        } catch {
          /* ignore */
        }
        dmOk = false;
      }
    }

    await db.insert(notificationLogs).values({
      userId: log.userId,
      groupId: log.groupId,
      type: "exercise_analyzed",
      payload: {
        exerciseLogId: log.id,
        caloriesBurned: parsed.calories_burned,
        channel: notifyLine ? "line_1to1" : "liff_upload",
        dmOk,
      },
      status: dmOk ? "sent" : "failed",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "analysis failed";
    if (notifyLine) {
      try {
        await pushMessage(input.lineUserId, [
          {
            type: "text",
            text: `วิเคราะห์รูปออกกำลังไม่สำเร็จ: ${msg}\nลองส่งรูปใหม่อีกครั้ง`,
          },
        ]);
      } catch {
        /* ignore */
      }
    }
    await db.insert(notificationLogs).values({
      userId: log.userId,
      groupId: log.groupId,
      type: "exercise_analyzed",
      payload: { exerciseLogId: log.id, error: msg },
      status: "failed",
    });
    throw e;
  }
}
