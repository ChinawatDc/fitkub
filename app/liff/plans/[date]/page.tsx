"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DaySummaryPanel, type DaySummaryPlan } from "@/components/liff/day-summary-panel";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useProfile } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

export default function PlanDetailPage() {
  const params = useParams();
  const date = String(params.date || "");
  const { ready, error, authHeaders, reLogin } = useLiff();
  const { profile: userProfile } = useProfile();
  const [plan, setPlan] = useState<DaySummaryPlan>(null);
  const [caloriesEaten, setCaloriesEaten] = useState(0);
  const [caloriesBurned, setCaloriesBurned] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetchAuthed(
          `/api/plans/${date}`,
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        if (!cancelled) {
          setPlan(data.plan);
          setCaloriesEaten(data.caloriesEaten ?? 0);
          setCaloriesBurned(data.caloriesBurned ?? 0);
        }
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "load failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, date, authHeaders, reLogin]);

  if (error) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <Alert variant="error">{error}</Alert>
      </main>
    );
  }
  if (!ready) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <LiffInitLoading />
      </main>
    );
  }

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title={isoToThaiDisplay(date)} subtitle="รายละเอียดแผนรายวัน" />
      <Link href="/liff/plans" className="text-sm text-emerald-800 underline-offset-2 hover:underline">
        ← กลับรายการแผน
      </Link>
      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading ? (
        <DataLoading label="กำลังโหลดแผน…" />
      ) : (
        <DaySummaryPanel
          planDate={date}
          caloriesEaten={caloriesEaten}
          caloriesBurned={caloriesBurned}
          plan={plan}
          eatingStyle={userProfile?.eatingStyle}
        />
      )}
    </main>
  );
}
