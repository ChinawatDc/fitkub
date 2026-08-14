import { describe, expect, it } from "vitest";
import { bangkokGeneratedLabel } from "@/lib/export/bangkok-label";

describe("bangkokGeneratedLabel", () => {
  it("includes timezone", () => {
    const label = bangkokGeneratedLabel("th", new Date("2026-08-14T05:00:00+07:00"));
    expect(label).toContain("(Asia/Bangkok)");
  });
});
