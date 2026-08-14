import { z } from "zod";
import { getAnthropicClient, getOpenAIClient, resolveLlmProvider } from "@/lib/ai/llm-client";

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

function parseVisionText(text: string): { parsed: FoodVisionResult; raw: unknown } {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Vision response had no JSON");
  }
  const raw = JSON.parse(jsonMatch[0]) as unknown;
  const parsed = foodVisionSchema.parse(raw);
  return { parsed, raw };
}

async function analyzeWithOpenAI(
  imageBytes: Buffer,
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp",
) {
  const client = getOpenAIClient();
  if (!client) throw new Error("OPENAI_API_KEY not set");
  const dataUrl = `data:${mediaType};base64,${imageBytes.toString("base64")}`;
  const response = await client.chat.completions.create({
    model: "gpt-4o",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: [
          { type: "text", text: USER_PROMPT },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
    max_tokens: 1024,
  });
  const text = response.choices[0]?.message?.content || "";
  return parseVisionText(text);
}

async function analyzeWithAnthropic(
  imageBytes: Buffer,
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp",
) {
  const client = getAnthropicClient();
  if (!client) throw new Error("ANTHROPIC_API_KEY not set");
  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1024,
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mediaType,
              data: imageBytes.toString("base64"),
            },
          },
          { type: "text", text: USER_PROMPT },
        ],
      },
    ],
  });
  const textBlock = response.content.find((c) => c.type === "text");
  const text = textBlock && textBlock.type === "text" ? textBlock.text : "";
  return parseVisionText(text);
}

export async function analyzeFoodImage(
  imageBytes: Buffer,
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp" = "image/jpeg",
): Promise<{ parsed: FoodVisionResult; raw: unknown }> {
  const provider = resolveLlmProvider();
  if (provider === "openai") return analyzeWithOpenAI(imageBytes, mediaType);
  if (provider === "anthropic") return analyzeWithAnthropic(imageBytes, mediaType);
  throw new Error("Set OPENAI_API_KEY or ANTHROPIC_API_KEY for food vision");
}
