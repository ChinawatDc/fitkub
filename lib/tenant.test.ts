import { describe, expect, it } from "vitest";
import {
  TRIAL_DAYS,
  canExportPdf,
  canUseAiMenu,
  canUseExerciseUpload,
  exerciseUploadBlockReason,
  isWithinTrial,
  memberLimitForPlan,
  normalizePlan,
  pdfBlockReason,
  planFeatures,
  trialEndsAt,
} from "@/lib/tenant";

const start = new Date("2026-01-01T00:00:00Z");

describe("plans", () => {
  it("normalizePlan", () => {
    expect(normalizePlan("pro")).toBe("pro");
    expect(normalizePlan("weird")).toBe("free");
    expect(normalizePlan(null)).toBe("free");
  });
  it("member limits", () => {
    expect(memberLimitForPlan("free")).toBe(2);
    expect(memberLimitForPlan("pro")).toBe(20);
    expect(planFeatures("plus").pdf).toBe(true);
  });
});

describe("trial and entitlements", () => {
  const free = { plan: "free", verifiedAt: start, createdAt: start };
  it("isWithinTrial", () => {
    expect(isWithinTrial(free, new Date(start.getTime() + 2 * 86400000))).toBe(true);
    expect(
      isWithinTrial(free, new Date(start.getTime() + (TRIAL_DAYS + 1) * 86400000)),
    ).toBe(false);
  });
  it("trialEndsAt is 7 days", () => {
    expect(trialEndsAt(free).getTime() - start.getTime()).toBe(TRIAL_DAYS * 86400000);
  });
  it("free outside trial cannot pdf or exercise upload", () => {
    const now = new Date(start.getTime() + 30 * 86400000);
    expect(canExportPdf(free, now)).toBe(false);
    expect(canUseExerciseUpload(free, now)).toBe(false);
    expect(pdfBlockReason({ ...free })).toBeTruthy();
    expect(exerciseUploadBlockReason({ ...free })).toMatch(/ทดลอง|แผนนี้/);
  });
  it("plus can exercise and pdf", () => {
    const g = { plan: "plus", verifiedAt: start };
    expect(canUseExerciseUpload(g)).toBe(true);
    expect(canExportPdf(g)).toBe(true);
    expect(canUseAiMenu(g)).toBe(true);
    expect(exerciseUploadBlockReason(g)).toBeNull();
  });
});
