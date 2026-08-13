"use client";

import { DaySummaryPanel } from "@/components/liff/day-summary-panel";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { useDashboardSummary, useProfile } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";

export default function LiffDashboardPage() {
  const { ready, error, profile } = useLiff();
  const { summary, error: loadError, loading } = useDashboardSummary();
  const { profile: userProfile } = useProfile();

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
      <PageHeader title="วันนี้" subtitle={profile?.displayName} />
      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && !summary ? (
        <DataLoading label="กำลังโหลดสรุปวันนี้…" />
      ) : (
        <DaySummaryPanel
          planDate={summary?.planDate || ""}
          caloriesEaten={summary?.caloriesToday ?? 0}
          caloriesBurned={summary?.caloriesBurnedToday ?? 0}
          plan={summary?.plan ?? null}
          eatingStyle={userProfile?.eatingStyle}
        />
      )}
    </main>
  );
}
