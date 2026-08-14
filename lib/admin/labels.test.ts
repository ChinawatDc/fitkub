import { describe, expect, it } from "vitest";
import { groupStatusLabel, planLabel, slipStatusLabel } from "@/lib/admin/labels";

describe("admin labels", () => {
  it("group status", () => {
    expect(groupStatusLabel("active")).toBe("ใช้งานอยู่");
    expect(groupStatusLabel("pending_verification")).toBe("รอยืนยัน");
    expect(groupStatusLabel("other")).toBe("other");
  });
  it("plan", () => {
    expect(planLabel("pro")).toBe("Pro");
    expect(planLabel(null)).toBe("Free");
  });
  it("slip", () => {
    expect(slipStatusLabel("pending")).toBe("รอตรวจ");
    expect(slipStatusLabel("approved")).toBe("อนุมัติแล้ว");
  });
});
