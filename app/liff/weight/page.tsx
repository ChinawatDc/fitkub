"use client";

import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { useWeightLogs } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import { toThaiDisplay } from "@/lib/thai-date";

export default function LiffWeightPage() {
  const { ready, error } = useLiff();
  const { items, error: loadError, loading } = useWeightLogs();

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

  const chronological = items.slice().reverse();
  const latest = chronological[chronological.length - 1];
  const chart = chronological.slice(-14);
  const values = chart.map((w) => Number(w.weightKg));
  const maxW = Math.max(...values, 1);
  const minW = Math.min(...values, maxW);

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="น้ำหนัก" subtitle="บันทึกด้วยคำสั่ง /น้ำหนัก ในกลุ่ม LINE" />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && items.length === 0 ? <DataLoading label="กำลังโหลดน้ำหนัก…" /> : null}

      {items.length === 0 && !loading ? (
        <EmptyState
          title="ยังไม่มีบันทึกน้ำหนัก"
          description="พิมพ์ /น้ำหนัก 65.5 ในกลุ่ม LINE ที่ active"
        />
      ) : (
        <>
          <Card className="flex flex-col gap-2 border-0 bg-[var(--foam)]">
            <CardTitle>ล่าสุด</CardTitle>
            <p className="text-3xl font-semibold text-emerald-950">
              {latest ? `${latest.weightKg} kg` : "—"}
            </p>
            {latest ? <CardDescription>{toThaiDisplay(latest.loggedAt)}</CardDescription> : null}
          </Card>

          <Card className="flex flex-col gap-3">
            <CardTitle>แนวโน้ม</CardTitle>
            <div className="flex h-28 items-end gap-1 rounded-2xl bg-[var(--foam)] p-3">
              {chart.map((w) => {
                const v = Number(w.weightKg);
                const h = maxW === minW ? 50 : ((v - minW) / (maxW - minW)) * 80 + 10;
                return (
                  <div key={w.loggedAt} className="flex flex-1 flex-col items-center gap-1">
                    <div
                      className="w-full rounded-t bg-emerald-600"
                      style={{ height: `${h}%` }}
                      title={`${toThaiDisplay(w.loggedAt)}: ${w.weightKg}`}
                    />
                  </div>
                );
              })}
            </div>
          </Card>

          <ul className="flex flex-col gap-2 text-sm text-stone-700">
            {items.slice(0, 8).map((w) => (
              <li
                key={w.loggedAt}
                className="flex items-center justify-between rounded-2xl border border-emerald-100/80 bg-white/80 px-3 py-2.5"
              >
                <span>{toThaiDisplay(w.loggedAt)}</span>
                <span className="font-medium">{w.weightKg} kg</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
