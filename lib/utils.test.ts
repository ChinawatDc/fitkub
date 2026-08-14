import { describe, expect, it } from "vitest";
import { bangkokDateKey, bangkokDateString, cn } from "@/lib/utils";

describe("utils", () => {
  it("cn merges", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
  it("bangkokDateString for known instant", () => {
    expect(bangkokDateString(new Date("2026-08-13T20:00:00Z"))).toBe("2026-08-14");
  });
  it("bangkokDateKey", () => {
    expect(bangkokDateKey("2026-08-14T01:00:00+07:00")).toBe("2026-08-14");
    expect(bangkokDateKey("not-a-date")).toBe("");
    expect(bangkokDateKey("2026-08-14xxx")).toBe("2026-08-14");
  });
});
