import { describe, expect, it, vi } from "vitest";
import { generateDailyMenuWithLlm } from "@/lib/ai/daily-menu";

vi.mock("@/lib/ai/llm-client", () => ({
  resolveLlmProvider: () => null,
  getOpenAIClient: () => null,
  getAnthropicClient: () => null,
}));

describe("generateDailyMenuWithLlm", () => {
  it("returns template when no AI key", async () => {
    const fallback = { meals: [{ meal_type: "lunch", suggestion: "x", calories: 1 }], workouts: [] };
    const out = await generateDailyMenuWithLlm({
      calorieBudget: 1800,
      activityLevel: "light",
      fallback,
    });
    expect(out.source).toBe("template");
    expect(out.payload).toEqual(fallback);
  });
});
