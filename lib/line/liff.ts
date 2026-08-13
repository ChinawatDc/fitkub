"use client";

import { useCallback, useEffect, useState } from "react";

declare global {
  interface Window {
    liff?: {
      init: (config: { liffId: string }) => Promise<void>;
      isLoggedIn: () => boolean;
      login: (config?: { redirectUri?: string }) => void;
      getIDToken: () => string | null;
      getProfile: () => Promise<{ userId: string; displayName: string; pictureUrl?: string }>;
      isInClient: () => boolean;
      ready: Promise<void>;
    };
  }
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
    if (!idToken) return {};
    return { Authorization: `Bearer ${idToken}` };
  }, [idToken]);

  return { ready, error, idToken, profile, authHeaders };
}
