import {
  getBearerToken,
  LineAuthError,
  lineAuthErrorResponse,
  verifyLineIdToken,
} from "@/lib/line/auth";

const DEFAULT_ADMIN_IDS = ["U8ff1c6f206880d64d532b400646bee16"];

export function getAdminLineUserIds(): string[] {
  const raw = process.env.ADMIN_LINE_USER_IDS?.trim();
  if (!raw) return DEFAULT_ADMIN_IDS;
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isAdminLineUserId(lineUserId: string): boolean {
  return getAdminLineUserIds().includes(lineUserId);
}

export async function assertAdminFromRequest(req: Request) {
  const token = getBearerToken(req);
  if (!token) {
    throw new Response(JSON.stringify({ error: "Unauthorized", code: "UNAUTHORIZED" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  try {
    const id = await verifyLineIdToken(token);
    if (!isAdminLineUserId(id.sub)) {
      throw new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }
    return id;
  } catch (e) {
    if (e instanceof Response) throw e;
    if (e instanceof LineAuthError) {
      throw new Response(JSON.stringify({ error: e.message, code: e.code }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    const res = lineAuthErrorResponse(e);
    throw new Response(await res.text(), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}
