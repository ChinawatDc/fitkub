import { z } from "zod";
import { getAnthropicClient, getOpenAIClient, resolveLlmProvider } from "@/lib/ai/llm-client";
import { buildSuggestedPlan, type PlanEngineInput } from "@/lib/nutrition/plan-engine";
import type { SuggestedPlanPayload } from "@/lib/nutrition/tdee";

const mealSchema = z.object({
  meal_type: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  suggestion: z.string(),
  calories: z.number(),
  suggested_time: z.string().optional(),
});

const workoutSchema = z.object({
  title: z.string(),
  minutes: z.number(),
  detail: z.string(),
});

export const llmPlanSchema = z.object({
  meals: z.array(mealSchema).min(1),
  workouts: z.array(workoutSchema).default([]),
});

export type DailyMenuLlmInput = PlanEngineInput & {
  allergies?: string[] | null;
  dietaryPreferences?: string[] | null;
  fallback: SuggestedPlanPayload;
};

export function parseJson(text: string) {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("no JSON");
  return JSON.parse(jsonMatch[0]) as unknown;
}

export async function generateDailyMenuWithLlm(
  input: DailyMenuLlmInput,
): Promise<{ payload: SuggestedPlanPayload; raw: unknown; source: "llm" | "template" }> {
  const fallback = input.fallback || buildSuggestedPlan(input);
  const allergies = (input.allergies || []).join(", ") || "ไม่มี";
  const prefs = (input.dietaryPreferences || []).join(", ") || "ไม่มี";
  const prompt = `สร้างแผนมื้ออาหารและออกกำลังกายสำหรับวันนี้เป็น JSON เท่านั้น (ภาษาไทยใน suggestion/title/detail):
{"meals":[{"meal_type":"breakfast|lunch|dinner|snack","suggestion":"...","calories":number,"suggested_time":"HH:MM"}],"workouts":[{"title":"...","minutes":number,"detail":"..."}]}
แคลอรี/วันรวมประมาณ ${input.calorieBudget} kcal
แบบกิน: ${input.eatingStyle || "normal_controlled"}
IF: ${input.ifProtocol || "-"} เริ่ม ${input.ifWindowStart || "-"}
แพ้: ${allergies}
ความชอบ: ${prefs}
จำนวนมื้อให้สอดคล้องแบบกิน และรวมแคลอรีใกล้เคียงแคลอรี/วัน`;

  try {
    let text = "";
    const provider = resolveLlmProvider();
    if (provider === "openai") {
      const client = getOpenAIClient();
      if (!client) throw new Error("OPENAI_API_KEY not set");
      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You are a Thai nutrition coach. Return JSON only. Meal suggestions in Thai. Estimates only, not medical advice.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: 1200,
      });
      text = response.choices[0]?.message?.content || "";
    } else if (provider === "anthropic") {
      const client = getAnthropicClient();
      if (!client) throw new Error("ANTHROPIC_API_KEY not set");
      const response = await client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1200,
        system:
          "You are a Thai nutrition coach. Return JSON only. Meal suggestions in Thai. Estimates only, not medical advice.",
        messages: [{ role: "user", content: prompt }],
      });
      const block = response.content.find((c) => c.type === "text");
      text = block && block.type === "text" ? block.text : "";
    } else {
      return { payload: fallback, raw: { skipped: "no_ai_key" }, source: "template" };
    }

    const raw = parseJson(text);
    const parsed = llmPlanSchema.parse(raw);
    const payload: SuggestedPlanPayload = {
      meals: parsed.meals,
      workouts: parsed.workouts.length ? parsed.workouts : fallback.workouts,
      eatingStyle: fallback.eatingStyle,
      ifWindow: fallback.ifWindow,
    };
    return { payload, raw, source: "llm" };
  } catch (e) {
    return {
      payload: fallback,
      raw: { error: e instanceof Error ? e.message : "llm_failed", fallback: true },
      source: "template",
    };
  }
}
