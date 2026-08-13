"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiff } from "@/lib/line/liff";

export type DashboardSummary = {
  planDate: string;
  caloriesToday: number;
  plan: {
    calorieBudget?: string | null;
    tdee?: string | null;
    summaryText?: string | null;
  } | null;
};

export type FoodItem = {
  id: string;
  foodName: string | null;
  calories: string | null;
  mealType: string | null;
  loggedAt: string;
  isConfirmed: boolean;
};

export type WeightItem = { loggedAt: string; weightKg: string };

export type ProfileData = {
  birthDate?: string | null;
  gender?: string | null;
  heightCm?: string | null;
  currentWeightKg?: string | null;
  startingWeightKg?: string | null;
  targetWeightKg?: string | null;
  targetDate?: string | null;
  activityLevel?: string | null;
  onboardingCompleted?: boolean | null;
};

export function useLiffAuthGate() {
  const liff = useLiff();
  return liff;
}

export function useDashboardSummary() {
  const { ready, authHeaders } = useLiff();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/dashboard/summary", { headers: authHeaders() });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        if (!cancelled) setSummary(data);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "load failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders]);

  return { summary, error, loading };
}

export function useFoodLogs(days = 7) {
  const { ready, authHeaders } = useLiff();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/food-logs?days=${days}`, { headers: authHeaders() });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        if (!cancelled) setItems(data.items || []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "load failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders, days]);

  return { items, error, loading };
}

export function useWeightLogs() {
  const { ready, authHeaders } = useLiff();
  const [items, setItems] = useState<WeightItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/weight-logs", { headers: authHeaders() });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        if (!cancelled) setItems(data.items || []);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "load failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders]);

  return { items, error, loading };
}

export function useProfile() {
  const { ready, authHeaders } = useLiff();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    try {
      const res = await fetch("/api/profile", { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "load failed");
      setProfile(data.profile ?? null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "load failed");
    } finally {
      setLoading(false);
    }
  }, [ready, authHeaders]);

  useEffect(() => {
    if (!ready) return;
    void reload();
  }, [ready, reload]);

  return { profile, error, loading, reload };
}
