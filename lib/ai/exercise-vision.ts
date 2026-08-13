import { z } from "zod";
import { getAnthropicClient, getOpenAIClient, resolveLlmProvider } from "@/lib/ai/llm-client";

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

function parseVisionText(text: string): { parsed: ExerciseVisionResult; raw: unknown } {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Exercise vision response had no JSON");
  }
  const raw = JSON.parse(jsonMatch[0]) as unknown;
  const parsed = exerciseVisionSchema.parse(raw);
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

export async function analyzeExerciseImage(
  imageBytes: Buffer,
  mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp" = "image/jpeg",
): Promise<{ parsed: ExerciseVisionResult; raw: unknown }> {
  const provider = resolveLlmProvider();
  if (provider === "openai") return analyzeWithOpenAI(imageBytes, mediaType);
  if (provider === "anthropic") return analyzeWithAnthropic(imageBytes, mediaType);
  throw new Error("Set OPENAI_API_KEY or ANTHROPIC_API_KEY for exercise vision");
}
