import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseVisionText } from "@/lib/ai/vision-json";
import { foodVisionSchema } from "@/lib/ai/food-vision";
import { exerciseVisionSchema } from "@/lib/ai/exercise-vision";
import { llmPlanSchema, parseJson } from "@/lib/ai/daily-menu";

const foodOk = {
  food_name: "ข้าวผัด",
  meal_type_guess: "lunch" as const,
  estimated_calories: 500,
  protein_g: 20,
  carbs_g: 60,
  fat_g: 15,
  confidence: "medium" as const,
  notes: "ประมาณการ",
};

describe("foodVisionSchema", () => {
  it("parses", () => {
    expect(foodVisionSchema.parse(foodOk).food_name).toBe("ข้าวผัด");
  });
  it("rejects bad confidence", () => {
    expect(() => foodVisionSchema.parse({ ...foodOk, confidence: "maybe" })).toThrow();
  });
});

describe("exerciseVisionSchema", () => {
  it("parses", () => {
    const r = exerciseVisionSchema.parse({
      activity_type: "run",
      activity_name: "วิ่ง",
      duration_min: 30,
      distance_km: 5,
      calories_burned: 300,
      confidence: "high",
      notes: "ok",
    });
    expect(r.activity_type).toBe("run");
  });
});

describe("parseVisionText", () => {
  const schema = z.object({ n: z.number() });
  it("extracts JSON in markdown", () => {
    const { parsed } = parseVisionText("```json\n{\"n\":1}\n```", schema, "no json");
    expect(parsed.n).toBe(1);
  });
  it("throws when no brace", () => {
    expect(() => parseVisionText("nope", schema, "no json")).toThrow("no json");
  });
  it("schema fail", () => {
    expect(() => parseVisionText('{"n":"x"}', schema, "no json")).toThrow();
  });
});

describe("daily-menu parseJson / llmPlanSchema", () => {
  it("parseJson", () => {
    expect(parseJson('pre {"a":1} post')).toEqual({ a: 1 });
    expect(() => parseJson("none")).toThrow("no JSON");
  });
  it("llmPlanSchema requires meals", () => {
    const p = llmPlanSchema.parse({
      meals: [{ meal_type: "lunch", suggestion: "x", calories: 1 }],
    });
    expect(p.workouts).toEqual([]);
    expect(() => llmPlanSchema.parse({ meals: [] })).toThrow();
  });
});
