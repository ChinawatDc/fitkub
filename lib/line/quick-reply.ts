import { getAppBaseUrl } from "@/lib/utils";

export type LineQuickReplyAction =
  | { type: "uri"; label: string; uri: string }
  | { type: "message"; label: string; text: string };

export type LineQuickReply = {
  items: Array<{ type: "action"; action: LineQuickReplyAction }>;
};

export type LineTextWithQuickReply = {
  type: "text";
  text: string;
  quickReply: LineQuickReply;
};

export function menuQuickReplyMessage(baseUrl = getAppBaseUrl()): LineTextWithQuickReply {
  return {
    type: "text",
    text: [
      "เลือกเมนู FitKub",
      "ส่งรูปอาหารได้ทั้งกลุ่มและแชทส่วนตัว",
      "ออกกำลัง: พิมพ์ /ออกกำลังรูป แล้วส่งรูปหน้าจอ",
    ].join("\n"),
    quickReply: {
      items: [
        {
          type: "action",
          action: { type: "uri", label: "วันนี้", uri: `${baseUrl}/liff/dashboard` },
        },
        {
          type: "action",
          action: { type: "uri", label: "แผน", uri: `${baseUrl}/liff/plans` },
        },
        {
          type: "action",
          action: { type: "uri", label: "อาหาร", uri: `${baseUrl}/liff/food` },
        },
        {
          type: "action",
          action: { type: "uri", label: "ออกกำลัง", uri: `${baseUrl}/liff/exercise` },
        },
        {
          type: "action",
          action: { type: "uri", label: "โปรไฟล์", uri: `${baseUrl}/liff/profile` },
        },
      ],
    },
  };
}
