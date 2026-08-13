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

export async function verifyLineIdToken(idToken: string): Promise<LineIdTokenPayload> {
  const clientId = getLineLoginChannelId();
  if (!clientId) {
    throw new Error("LINE_LOGIN_CHANNEL_ID or LIFF_ID is required");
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
    throw new Error(`LINE ID token verify failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as LineIdTokenPayload;
  if (!data.sub) {
    throw new Error("LINE ID token missing sub");
  }
  return data;
}

export function getBearerToken(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (!h?.startsWith("Bearer ")) return null;
  return h.slice(7).trim() || null;
}
