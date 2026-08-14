import { describe, expect, it } from "vitest";
import { bangkokWeekBounds, isBangkokSunday } from "@/lib/nutrition/weekly";

describe("bangkok week", () => {
  it("Wednesday maps to Mon–Sun", () => {
    const { weekStart, weekEnd } = bangkokWeekBounds(new Date("2026-08-12T12:00:00+07:00"));
    expect(weekStart).toBe("2026-08-10");
    expect(weekEnd).toBe("2026-08-16");
  });
  it("Sunday is start of that week's Sunday end", () => {
    const { weekStart, weekEnd } = bangkokWeekBounds(new Date("2026-08-16T12:00:00+07:00"));
    expect(weekStart).toBe("2026-08-10");
    expect(weekEnd).toBe("2026-08-16");
  });
  it("isBangkokSunday", () => {
    expect(isBangkokSunday(new Date("2026-08-16T12:00:00+07:00"))).toBe(true);
    expect(isBangkokSunday(new Date("2026-08-14T12:00:00+07:00"))).toBe(false);
  });
});
