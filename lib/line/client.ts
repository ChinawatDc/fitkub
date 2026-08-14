import { createHmac, timingSafeEqual } from "crypto";
import { env } from "@/lib/env";
import type { FlexBubble } from "@/lib/line/flex-messages";
import type { LineQuickReply } from "@/lib/line/quick-reply";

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
  | { type: "text"; text: string; quickReply?: LineQuickReply }
  | {
      type: "flex";
      altText: string;
      contents: FlexBubble;
    }
  | {
      type: "template";
      altText: string;
      template: {
        type: "buttons";
        text: string;
        actions: LineUriAction[];
      };
    };

export {
  adminOpenButtonsMessage,
  dailyPlanFlexMessage,
  dmOnboardingButtonsMessage,
  exerciseAnalysisFlexMessage,
  foodAnalysisFlexMessage,
  groupReadyButtonsMessage,
  verifyButtonsMessage,
  welcomeMemberButtonsMessage,
} from "@/lib/line/flex-messages";

export { menuQuickReplyMessage } from "@/lib/line/quick-reply";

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

/** LINE group member user IDs (paginated). Bot must be in the group. */
export async function getGroupMemberUserIds(lineGroupId: string): Promise<string[]> {
  const ids: string[] = [];
  let start: string | undefined;
  for (let page = 0; page < 20; page++) {
    const q = start ? `?start=${encodeURIComponent(start)}` : "";
    const data = (await lineFetch(
      `/group/${encodeURIComponent(lineGroupId)}/members/ids${q}`,
    )) as { memberIds?: string[]; next?: string };
    ids.push(...(data.memberIds || []));
    if (!data.next) break;
    start = data.next;
  }
  return ids;
}

export async function downloadMessageContent(
  messageId: string,
  opts?: { maxBytes?: number },
): Promise<Buffer> {
  const maxBytes = opts?.maxBytes ?? 4 * 1024 * 1024;
  const res = await fetch(`${LINE_API}/message/${encodeURIComponent(messageId)}/content`, {
    headers: { Authorization: `Bearer ${env.lineChannelAccessToken}` },
  });
  if (!res.ok) {
    throw new Error(`LINE content download failed: ${res.status}`);
  }
  const len = Number(res.headers.get("content-length") || 0);
  if (len > maxBytes) {
    throw new Error(`รูปใหญ่เกิน ${Math.round(maxBytes / (1024 * 1024))}MB — ส่งรูปที่เล็กกว่า`);
  }
  const ab = await res.arrayBuffer();
  const buf = Buffer.from(ab);
  if (buf.byteLength > maxBytes) {
    throw new Error(`รูปใหญ่เกิน ${Math.round(maxBytes / (1024 * 1024))}MB — ส่งรูปที่เล็กกว่า`);
  }
  return buf;
}
