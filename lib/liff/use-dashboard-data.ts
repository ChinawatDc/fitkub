"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

export type DashboardSummary = {
  planDate: string;
  caloriesToday: number;
  caloriesBurnedToday?: number;
  caloriesNetToday?: number;
  caloriesRemaining?: number | null;
  plan: {
    calorieBudget?: string | null;
    tdee?: string | null;
    summaryText?: string | null;
    suggestedMeals?: unknown;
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

export type WeightItem = { id: string; loggedAt: string; weightKg: string; createdAt?: string };

export type ProfileData = {
  birthDate?: string | null;
  gender?: string | null;
  heightCm?: string | null;
  currentWeightKg?: string | null;
  startingWeightKg?: string | null;
  targetWeightKg?: string | null;
  targetDate?: string | null;
  activityLevel?: string | null;
  calorieGoalPreset?: string | null;
  eatingStyle?: string | null;
  ifProtocol?: string | null;
  ifWindowStart?: string | null;
  exerciseFrequency?: string | null;
  exerciseTypes?: string[] | null;
  onboardingCompleted?: boolean | null;
  habitPingEnabled?: boolean | null;
};

export function useDashboardHome() {
  const { ready, authHeaders, reLogin } = useLiff();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const headers = authHeaders();
        const [summaryRes, profileRes] = await Promise.all([
          fetchAuthed("/api/dashboard/summary", { headers }, authHeaders, reLogin),
          fetchAuthed("/api/profile", { headers }, authHeaders, reLogin),
        ]);
        if (!summaryRes || !profileRes) return;

        const [summaryData, profileData] = await Promise.all([
          summaryRes.json(),
          profileRes.json(),
        ]);
        if (!summaryRes.ok) throw new Error(summaryData.error || "load summary failed");
        if (!profileRes.ok) throw new Error(profileData.error || "load profile failed");
        if (!cancelled) {
          setSummary(summaryData);
          setProfile(profileData.profile ?? null);
          setError(null);
        }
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
  }, [ready, authHeaders, reLogin]);

  return { summary, profile, error, loading };
}

export function useDashboardSummary() {
  const { ready, authHeaders, reLogin } = useLiff();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchAuthed(
          "/api/dashboard/summary",
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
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
  }, [ready, authHeaders, reLogin]);

  return { summary, error, loading };
}

export function useFoodLogs(days = 7) {
  const { ready, authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchAuthed(
          `/api/food-logs?days=${days}`,
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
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
  }, [ready, authHeaders, days, reLogin]);

  return { items, error, loading };
}

export function useWeightLogs() {
  const { ready, authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<WeightItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    try {
      const res = await fetchAuthed(
        "/api/weight-logs",
        { headers: authHeaders() },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "load failed");
      setItems(data.items || []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "load failed");
    } finally {
      setLoading(false);
    }
  }, [ready, authHeaders, reLogin]);

  useEffect(() => {
    if (!ready) return;
    void reload();
  }, [ready, reload]);

  return { items, error, loading, reload };
}

export function useProfile() {
  const { ready, authHeaders, reLogin } = useLiff();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    try {
      const res = await fetchAuthed(
        "/api/profile",
        { headers: authHeaders() },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "load failed");
      setProfile(data.profile ?? null);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "load failed");
    } finally {
      setLoading(false);
    }
  }, [ready, authHeaders, reLogin]);

  useEffect(() => {
    if (!ready) return;
    void reload();
  }, [ready, reload]);

  return { profile, error, loading, reload };
}
