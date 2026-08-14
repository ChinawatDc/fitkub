import { z } from "zod";
import { analyzeImageToJson } from "@/lib/ai/vision-json";
import type { VisionMediaType } from "@/lib/image/prepare-for-vision";

export const foodVisionSchema = z.object({
  food_name: z.string(),
  meal_type_guess: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional().default("snack"),
  estimated_calories: z.number(),
  protein_g: z.number(),
  carbs_g: z.number(),
  fat_g: z.number(),
  confidence: z.enum(["low", "medium", "high"]),
  notes: z.string(),
});

export type FoodVisionResult = z.infer<typeof foodVisionSchema>;

const SYSTEM = `You are a nutrition estimator for Thai and international meals.
Estimate from a food photo. Return JSON only, no markdown.
Be conservative with portions when unsure. Values are estimates.
food_name and notes MUST be written in Thai (ภาษาไทย) — everyday Thai dish names, e.g. "ข้าวผัดกุ้ง", not English.
Do not infer meal from the dish. meal_type_guess may be any enum; the app overwrites it from send time.
confidence stays an English enum as specified.`;

const USER_PROMPT = `ประมาณโภชนาการจากรูปนี้ ตอบเป็น JSON เท่านั้น:
{"food_name":"ชื่ออาหารภาษาไทย","meal_type_guess":"snack","estimated_calories":number,"protein_g":number,"carbs_g":number,"fat_g":number,"confidence":"low|medium|high","notes":"หมายเหตุภาษาไทย"}
food_name และ notes ต้องเป็นภาษาไทย
อย่าเดามื้อจากชนิดอาหาร — ใส่ meal_type_guess เป็น snack ได้`;

export async function analyzeFoodImage(
  imageBytes: Buffer,
  mediaType: VisionMediaType = "image/jpeg",
): Promise<{ parsed: FoodVisionResult; raw: unknown }> {
  return analyzeImageToJson({
    system: SYSTEM,
    userPrompt: USER_PROMPT,
    schema: foodVisionSchema,
    imageBytes,
    mediaType,
    noJsonError: "Vision response had no JSON",
  });
}
