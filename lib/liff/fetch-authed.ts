"use client";

export function isLineTokenExpiredPayload(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const d = data as { code?: string; error?: string };
  if (d.code === "LINE_ID_TOKEN_EXPIRED") return true;
  if (typeof d.error === "string" && /idtoken expired|id token expired/i.test(d.error)) {
    return true;
  }
  return false;
}

type AuthHeadersFn = () => Record<string, string>;

/**
 * Fetch with LIFF bearer. On LINE ID token expiry, calls reLogin() and returns null.
 */
export async function fetchAuthed(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  authHeaders: AuthHeadersFn,
  reLogin: () => void,
): Promise<Response | null> {
  const headers = {
    ...(init?.headers || {}),
    ...authHeaders(),
  };
  const res = await fetch(input, { ...init, headers });
  if (res.status !== 401) return res;

  let data: unknown = null;
  try {
    data = await res.clone().json();
  } catch {
    /* ignore */
  }
  if (isLineTokenExpiredPayload(data)) {
    reLogin();
    return null;
  }
  return res;
}
