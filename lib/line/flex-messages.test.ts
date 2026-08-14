import { describe, expect, it } from "vitest";
import { foodAnalysisFlexMessage, verifyButtonsMessage } from "@/lib/line/flex-messages";
import { menuQuickReplyMessage } from "@/lib/line/quick-reply";

describe("flex messages", () => {
  it("verifyButtonsMessage has LIFF uri", () => {
    const msg = verifyButtonsMessage("hello", "https://fitkub.test/liff/verify?group_id=1");
    expect(msg.type).toBe("flex");
    expect(msg.altText).toContain("FitKub");
    const json = JSON.stringify(msg);
    expect(json).toContain("/liff/verify");
  });
  it("foodAnalysisFlexMessage is an estimate", () => {
    const msg = foodAnalysisFlexMessage({
      foodName: "ข้าวผัด",
      mealType: "lunch",
      calories: 500,
      proteinG: 20,
      carbsG: 50,
      fatG: 10,
      confidence: "medium",
      notes: "ประมาณการ",
      editUrl: "https://fitkub.test/liff/food/1/edit",
    });
    expect(msg.altText).toContain("ประมาณการ");
    expect(JSON.stringify(msg)).toContain("/liff/food/");
  });
});

describe("menuQuickReplyMessage", () => {
  it("has dashboard and food items", () => {
    const msg = menuQuickReplyMessage("https://fitkub.test");
    expect(msg.quickReply.items.length).toBeGreaterThanOrEqual(4);
    expect(JSON.stringify(msg)).toContain("/liff/dashboard");
  });
});
