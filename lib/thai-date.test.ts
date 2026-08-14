import { describe, expect, it } from "vitest";
import {
  dateToThaiLong,
  isoToThaiDisplay,
  thaiDisplayToIso,
  toBuddhistYear,
  toGregorianYear,
  toThaiDisplay,
} from "@/lib/thai-date";

describe("thai-date", () => {
  it("year conversion", () => {
    expect(toBuddhistYear(2026)).toBe(2569);
    expect(toGregorianYear(2569)).toBe(2026);
  });
  it("isoToThaiDisplay", () => {
    expect(isoToThaiDisplay("2026-08-13")).toBe("13/08/2569");
    expect(isoToThaiDisplay(null)).toBe("");
    expect(isoToThaiDisplay("nope")).toBe("");
  });
  it("thaiDisplayToIso valid and invalid Feb 31", () => {
    expect(thaiDisplayToIso("13/08/2569")).toBe("2026-08-13");
    expect(thaiDisplayToIso("31-02-2569")).toBeNull();
    expect(thaiDisplayToIso("bad")).toBeNull();
  });
  it("toThaiDisplay Date", () => {
    expect(toThaiDisplay(new Date(2026, 7, 13))).toBe("13/08/2569");
  });
  it("dateToThaiLong", () => {
    expect(dateToThaiLong(new Date(2026, 7, 13))).toBe("13 สิงหาคม 2569");
  });
});
