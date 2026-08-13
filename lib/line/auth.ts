import { NextResponse } from "next/server";
import { upsertUserByLineId } from "@/lib/users";

function getLineLoginChannelId(): string {
  if (process.env.LINE_LOGIN_CHANNEL_ID) return process.env.LINE_LOGIN_CHANNEL_ID;
  const liff = process.env.LIFF_ID || process.env.NEXT_PUBLIC_LIFF_ID || "";
  const m = liff.match(/^(\d+)-/);
  if (m) return m[1];
  return liff;
}

export type LineIdTokenPayload = {
  sub: string;
  name?: string;
  picture?: string;
  exp: number;
  iss: string;
  aud: string;
};

export type LineAuthCode = "LINE_ID_TOKEN_EXPIRED" | "UNAUTHORIZED";

export class LineAuthError extends Error {
  code: LineAuthCode;

  constructor(message: string, code: LineAuthCode) {
    super(message);
    this.name = "LineAuthError";
    this.code = code;
  }
}

export function isTokenExpiredMessage(text: string): boolean {
  const t = text.toLowerCase();
  return t.includes("idtoken expired") || t.includes("id token expired");
}

export async function verifyLineIdToken(idToken: string): Promise<LineIdTokenPayload> {
  const clientId = getLineLoginChannelId();
  if (!clientId) {
    throw new LineAuthError("LINE_LOGIN_CHANNEL_ID or LIFF_ID is required", "UNAUTHORIZED");
  }

  const body = new URLSearchParams({
    id_token: idToken,
    client_id: clientId,
  });

  const res = await fetch("https://api.line.me/oauth2/v2.1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    if (isTokenExpiredMessage(text)) {
      throw new LineAuthError(`LINE ID token expired: ${text}`, "LINE_ID_TOKEN_EXPIRED");
    }
    throw new LineAuthError(`LINE ID token verify failed: ${res.status} ${text}`, "UNAUTHORIZED");
  }

  const data = (await res.json()) as LineIdTokenPayload;
  if (!data.sub) {
    throw new LineAuthError("LINE ID token missing sub", "UNAUTHORIZED");
  }
  return data;
}

export function getBearerToken(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (!h?.startsWith("Bearer ")) return null;
  return h.slice(7).trim() || null;
}

export function lineAuthErrorResponse(e: unknown) {
  if (e instanceof LineAuthError) {
    return NextResponse.json({ error: e.message, code: e.code }, { status: 401 });
  }
  const msg = e instanceof Error ? e.message : "Unauthorized";
  if (isTokenExpiredMessage(msg)) {
    return NextResponse.json(
      { error: msg, code: "LINE_ID_TOKEN_EXPIRED" },
      { status: 401 },
    );
  }
  return NextResponse.json({ error: msg, code: "UNAUTHORIZED" }, { status: 401 });
}

/** Verify bearer ID token and upsert user. Throws LineAuthError. */
export async function requireLineUser(req: Request) {
  const token = getBearerToken(req);
  if (!token) {
    throw new LineAuthError("Unauthorized", "UNAUTHORIZED");
  }
  const id = await verifyLineIdToken(token);
  const user = await upsertUserByLineId({
    lineUserId: id.sub,
    displayName: id.name,
    pictureUrl: id.picture,
  });
  return { id, user };
}
