import { describe, expect, it } from "vitest";
import { mealTypeFromLocalTime } from "@/lib/food/meal-from-time";

describe("mealTypeFromLocalTime Bangkok", () => {
  it("breakfast 04:00–10:59", () => {
    expect(mealTypeFromLocalTime(new Date("2026-08-14T04:00:00+07:00"))).toBe("breakfast");
    expect(mealTypeFromLocalTime(new Date("2026-08-14T10:59:00+07:00"))).toBe("breakfast");
  });
  it("lunch 11:00–14:29", () => {
    expect(mealTypeFromLocalTime(new Date("2026-08-14T11:00:00+07:00"))).toBe("lunch");
    expect(mealTypeFromLocalTime(new Date("2026-08-14T14:29:00+07:00"))).toBe("lunch");
  });
  it("dinner 14:30–20:59", () => {
    expect(mealTypeFromLocalTime(new Date("2026-08-14T14:30:00+07:00"))).toBe("dinner");
    expect(mealTypeFromLocalTime(new Date("2026-08-14T20:59:00+07:00"))).toBe("dinner");
  });
  it("snack late and early", () => {
    expect(mealTypeFromLocalTime(new Date("2026-08-14T21:00:00+07:00"))).toBe("snack");
    expect(mealTypeFromLocalTime(new Date("2026-08-14T03:00:00+07:00"))).toBe("snack");
  });
});
