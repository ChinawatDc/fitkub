import { describe, expect, it } from "vitest";
import { habitConfirmText, parseHabitCommand } from "@/lib/habits";

describe("parseHabitCommand", () => {
  it("water sleep workout", () => {
    expect(parseHabitCommand("/น้ำ 8")).toEqual({ habitType: "water", value: 8 });
    expect(parseHabitCommand("/นอน 7.5")).toEqual({ habitType: "sleep", value: 7.5 });
    expect(parseHabitCommand("/ออกกำลัง 30 วิ่ง")).toEqual({
      habitType: "workout",
      value: 30,
      note: "วิ่ง",
    });
  });
  it("rejects other text", () => {
    expect(parseHabitCommand("/แผน")).toBeNull();
    expect(parseHabitCommand("/น้ำ")).toBeNull();
  });
});

describe("habitConfirmText", () => {
  it("formats", () => {
    expect(habitConfirmText("water", 8)).toContain("8");
    expect(habitConfirmText("sleep", 7)).toContain("7");
    expect(habitConfirmText("workout", 30, "วิ่ง")).toContain("วิ่ง");
  });
});
