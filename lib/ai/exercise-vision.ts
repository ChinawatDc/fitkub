import { z } from "zod";
import { analyzeImageToJson } from "@/lib/ai/vision-json";
import type { VisionMediaType } from "@/lib/image/prepare-for-vision";

export const exerciseVisionSchema = z.object({
  activity_type: z.enum(["run", "walk", "bike", "strength", "other"]),
  activity_name: z.string(),
  duration_min: z.number().nullable(),
  distance_km: z.number().nullable(),
  calories_burned: z.number(),
  confidence: z.enum(["low", "medium", "high"]),
  notes: z.string(),
});

export type ExerciseVisionResult = z.infer<typeof exerciseVisionSchema>;

const SYSTEM = `You estimate workout stats from a photo of a fitness screen
(treadmill, watch, gym machine, Strava, Apple Fitness, etc.).
Return JSON only. Values are estimates when the screen is unclear.
activity_name and notes MUST be Thai. activity_type and confidence stay English enums.
If calories are not visible, estimate conservatively from duration/distance when possible; otherwise use a low estimate and note uncertainty.`;

const USER_PROMPT = `อ่านค่าออกกำลังจากรูปนี้ ตอบ JSON เท่านั้น:
{"activity_type":"run|walk|bike|strength|other","activity_name":"ชื่อภาษาไทย","duration_min":number|null,"distance_km":number|null,"calories_burned":number,"confidence":"low|medium|high","notes":"หมายเหตุภาษาไทย"}`;

export async function analyzeExerciseImage(
  imageBytes: Buffer,
  mediaType: VisionMediaType = "image/jpeg",
): Promise<{ parsed: ExerciseVisionResult; raw: unknown }> {
  return analyzeImageToJson({
    system: SYSTEM,
    userPrompt: USER_PROMPT,
    schema: exerciseVisionSchema,
    imageBytes,
    mediaType,
    noJsonError: "Exercise vision response had no JSON",
  });
}
