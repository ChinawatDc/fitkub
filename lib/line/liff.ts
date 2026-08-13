"use client";

import { useCallback, useEffect, useState } from "react";

declare global {
  interface Window {
    liff?: {
      init: (config: { liffId: string }) => Promise<void>;
      isLoggedIn: () => boolean;
      login: (config?: { redirectUri?: string }) => void;
      logout: () => void;
      getIDToken: () => string | null;
      getProfile: () => Promise<{ userId: string; displayName: string; pictureUrl?: string }>;
      isInClient: () => boolean;
      ready: Promise<void>;
    };
  }
}

export function isJwtExpired(token: string, skewSec = 60): boolean {
  try {
    const part = token.split(".")[1];
    if (!part) return true;
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(json) as { exp?: number };
    if (typeof payload.exp !== "number") return true;
    return payload.exp * 1000 < Date.now() + skewSec * 1000;
  } catch {
    return true;
  }
}

function reLoginNow() {
  if (!window.liff) return;
  try {
    if (window.liff.isLoggedIn()) {
      window.liff.logout();
    }
  } catch {
    /* ignore */
  }
  window.liff.login({ redirectUri: window.location.href });
}

export function useLiff() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<{
    userId: string;
    displayName: string;
    pictureUrl?: string;
  } | null>(null);

  const reLogin = useCallback(() => {
    reLoginNow();
  }, []);

  useEffect(() => {
    const liffId = process.env.NEXT_PUBLIC_LIFF_ID;
    if (!liffId) {
      setError("NEXT_PUBLIC_LIFF_ID is not set");
      return;
    }

    let cancelled = false;

    async function boot() {
      try {
        if (!window.liff) {
          await new Promise<void>((resolve, reject) => {
            const s = document.createElement("script");
            s.src = "https://static.line-scdn.net/liff/edge/2/sdk.js";
            s.onload = () => resolve();
            s.onerror = () => reject(new Error("Failed to load LIFF SDK"));
            document.head.appendChild(s);
          });
        }
        await window.liff!.init({ liffId: liffId! });
        if (!window.liff!.isLoggedIn()) {
          window.liff!.login({ redirectUri: window.location.href });
          return;
        }
        const token = window.liff!.getIDToken();
        if (!token || isJwtExpired(token)) {
          reLoginNow();
          return;
        }
        const p = await window.liff!.getProfile();
        if (!cancelled) {
          setIdToken(token);
          setProfile(p);
          setReady(true);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "LIFF init failed");
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  const authHeaders = useCallback((): Record<string, string> => {
    const token = window.liff?.getIDToken() ?? null;
    if (!token) return {};
    if (isJwtExpired(token)) {
      reLoginNow();
      return {};
    }
    return { Authorization: `Bearer ${token}` };
  }, []);

  return { ready, error, idToken, profile, authHeaders, reLogin };
}
