import { createHmac, timingSafeEqual } from "crypto";
import { env } from "@/lib/env";
import { getAppBaseUrl } from "@/lib/utils";

const LINE_API = "https://api-data.line.me/v2/bot";
const LINE_MSG = "https://api.line.me/v2/bot";

export function verifyLineSignature(body: string, signature: string | null): boolean {
  if (!signature) return false;
  const hash = createHmac("sha256", env.lineChannelSecret).update(body).digest("base64");
  try {
    const a = Buffer.from(hash);
    const b = Buffer.from(signature);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

async function lineFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${LINE_MSG}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.lineChannelAccessToken}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`LINE API ${path} failed: ${res.status} ${text}`);
  }
  if (res.status === 204) return null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return null;
}

export type LineUriAction = { type: "uri"; label: string; uri: string };

export type LineMessage =
  | { type: "text"; text: string }
  | {
      type: "template";
      altText: string;
      template: {
        type: "buttons";
        text: string;
        actions: LineUriAction[];
      };
    };

export async function replyMessage(replyToken: string, messages: LineMessage[]) {
  return lineFetch("/message/reply", {
    method: "POST",
    body: JSON.stringify({ replyToken, messages }),
  });
}

export async function pushMessage(to: string, messages: LineMessage[]) {
  return lineFetch("/message/push", {
    method: "POST",
    body: JSON.stringify({ to, messages }),
  });
}

export async function leaveGroup(groupId: string) {
  return lineFetch(`/group/${encodeURIComponent(groupId)}/leave`, { method: "POST" });
}

export async function getGroupSummary(groupId: string): Promise<{
  groupId: string;
  groupName: string;
  pictureUrl?: string;
}> {
  return lineFetch(`/group/${encodeURIComponent(groupId)}/summary`);
}

export async function downloadMessageContent(messageId: string): Promise<Buffer> {
  const res = await fetch(`${LINE_API}/message/${encodeURIComponent(messageId)}/content`, {
    headers: { Authorization: `Bearer ${env.lineChannelAccessToken}` },
  });
  if (!res.ok) {
    throw new Error(`LINE content download failed: ${res.status}`);
  }
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}

function buttonsMessage(
  altText: string,
  text: string,
  actions: LineUriAction[],
): LineMessage {
  return {
    type: "template",
    altText,
    template: {
      type: "buttons",
      text: text.slice(0, 160),
      actions: actions.slice(0, 4),
    },
  };
}

export function verifyButtonsMessage(text: string, verifyUrl: string): LineMessage {
  return buttonsMessage("ยืนยันกลุ่ม FitKub", text, [
    { type: "uri", label: "ยืนยันกลุ่ม", uri: verifyUrl },
  ]);
}

export function welcomeMemberButtonsMessage(baseUrl = getAppBaseUrl()): LineMessage {
  return buttonsMessage(
    "ตั้งโปรไฟล์ FitKub",
    "ยินดีต้อนรับ FitKub!\nตั้งโปรไฟล์ของตัวเองเพื่อคำนวณงบแคล (ไม่ต้องยืนยันกลุ่มซ้ำ)",
    [
      { type: "uri", label: "ตั้งโปรไฟล์", uri: `${baseUrl}/liff/onboarding` },
      { type: "uri", label: "เปิดแดชบอร์ด", uri: `${baseUrl}/liff/dashboard` },
    ],
  );
}

export function groupReadyButtonsMessage(baseUrl = getAppBaseUrl()): LineMessage {
  return buttonsMessage(
    "กลุ่ม FitKub พร้อมใช้",
    "กลุ่มพร้อมใช้แล้ว!\nสมาชิกแต่ละคนกดตั้งโปรไฟล์ของตัวเองได้เลย",
    [
      { type: "uri", label: "ตั้งโปรไฟล์", uri: `${baseUrl}/liff/onboarding` },
      { type: "uri", label: "เปิดแดชบอร์ด", uri: `${baseUrl}/liff/dashboard` },
    ],
  );
}

export function menuButtonsMessage(baseUrl = getAppBaseUrl()): LineMessage {
  return buttonsMessage("เมนู FitKub", "เลือกเมนู FitKub", [
    { type: "uri", label: "วันนี้", uri: `${baseUrl}/liff/dashboard` },
    { type: "uri", label: "อาหาร", uri: `${baseUrl}/liff/food` },
    { type: "uri", label: "น้ำหนัก", uri: `${baseUrl}/liff/weight` },
    { type: "uri", label: "โปรไฟล์", uri: `${baseUrl}/liff/profile` },
  ]);
}
