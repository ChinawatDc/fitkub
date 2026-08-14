import { describe, expect, it } from "vitest";
import {
  buildSuggestedPlan,
  formatIfWindowLine,
  shouldRemindIfWindowClose,
} from "@/lib/nutrition/plan-engine";

const base = {
  calorieBudget: 1800,
  activityLevel: "moderate" as const,
};

describe("buildSuggestedPlan", () => {
  it("clean meals", () => {
    const p = buildSuggestedPlan({ ...base, eatingStyle: "clean" });
    expect(p.eatingStyle).toBe("clean");
    expect(p.meals.some((m) => m.suggestion.includes("ผัก"))).toBe(true);
    expect(p.ifWindow).toBeUndefined();
  });
  it("IF window from start + protocol", () => {
    const p = buildSuggestedPlan({
      ...base,
      eatingStyle: "if",
      ifProtocol: "16:8",
      ifWindowStart: "12:00",
    });
    expect(p.ifWindow).toEqual({ start: "12:00", end: "20:00", protocol: "16:8" });
  });
  it("workouts from exercise types", () => {
    const p = buildSuggestedPlan({
      ...base,
      exerciseTypes: ["running", "weights"],
      exerciseFrequency: "daily",
    });
    expect(p.workouts.some((w) => w.title.includes("วิ่ง"))).toBe(true);
    expect(p.workouts.some((w) => w.title.includes("เวท"))).toBe(true);
  });
});

describe("shouldRemindIfWindowClose", () => {
  it("false when not IF", () => {
    expect(shouldRemindIfWindowClose({ eatingStyle: "clean", nowHhMm: "20:00" })).toBe(false);
  });
  it("true within 1h of window end", () => {
    expect(
      shouldRemindIfWindowClose({
        eatingStyle: "if",
        ifProtocol: "16:8",
        ifWindowStart: "12:00",
        nowHhMm: "20:30",
      }),
    ).toBe(true);
  });
  it("false far from window end", () => {
    expect(
      shouldRemindIfWindowClose({
        eatingStyle: "if",
        ifProtocol: "16:8",
        ifWindowStart: "12:00",
        nowHhMm: "10:00",
      }),
    ).toBe(false);
  });
});

describe("formatIfWindowLine", () => {
  it("null without window", () => {
    expect(formatIfWindowLine({ meals: [], workouts: [] })).toBeNull();
  });
  it("formats", () => {
    expect(
      formatIfWindowLine({
        meals: [],
        workouts: [],
        ifWindow: { start: "12:00", end: "20:00", protocol: "16:8" },
      }),
    ).toBe("IF 16:8: กิน 12:00–20:00");
  });
});
