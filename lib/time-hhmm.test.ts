import { describe, expect, it } from "vitest";
import { hhmmFromTime, normalizeIfStart } from "@/lib/time-hhmm";

describe("time-hhmm", () => {
  it("parses", () => {
    expect(hhmmFromTime("9:05")).toBe("09:05");
    expect(hhmmFromTime("12:00:00")).toBe("12:00");
  });
  it("invalid", () => {
    expect(hhmmFromTime(null)).toBeNull();
    expect(hhmmFromTime("noon")).toBeNull();
  });
  it("normalizeIfStart", () => {
    expect(normalizeIfStart("12:00")).toBe("12:00:00");
    expect(normalizeIfStart("")).toBeNull();
  });
});
