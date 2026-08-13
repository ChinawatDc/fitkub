"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/field";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useWeightLogs } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import { toThaiDisplay } from "@/lib/thai-date";

function deltaLabel(latest: number, previous: number | null): string | null {
  if (previous == null || Number.isNaN(previous)) return null;
  const d = Math.round((latest - previous) * 10) / 10;
  if (d === 0) return "เท่าเดิมกับครั้งก่อน";
  if (d < 0) return `ลด ${Math.abs(d)} kg จากครั้งก่อน`;
  return `เพิ่ม ${d} kg จากครั้งก่อน`;
}

export default function LiffWeightPage() {
  const { ready, error, authHeaders, reLogin } = useLiff();
  const { items, error: loadError, loading, reload } = useWeightLogs();
  const [kg, setKg] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const chronological = useMemo(() => items.slice().reverse(), [items]);
  const latest = chronological[chronological.length - 1];
  const previous = chronological.length >= 2 ? chronological[chronological.length - 2] : null;
  const chart = chronological.slice(-14);
  const values = chart.map((w) => Number(w.weightKg));
  const maxW = Math.max(...values, 1);
  const minW = Math.min(...values, maxW);

  const latestN = latest ? Number(latest.weightKg) : null;
  const prevN = previous ? Number(previous.weightKg) : null;
  const delta =
    latestN != null && !Number.isNaN(latestN) ? deltaLabel(latestN, prevN) : null;

  async function saveWeight() {
    const n = Number(kg);
    if (!kg.trim() || Number.isNaN(n) || n <= 0) {
      setSaveError("กรอกน้ำหนักเป็นตัวเลขมากกว่า 0");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetchAuthed(
        "/api/weight-logs",
        {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ weightKg: n }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "บันทึกไม่สำเร็จ");
      setKg("");
      await reload();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  }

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
      <PageHeader title="น้ำหนัก" subtitle="บันทึกในแอปหรือพิมพ์ /น้ำหนัก ในแชทส่วนตัว" />

      <Card className="flex flex-col gap-3">
        <CardTitle>บันทึกน้ำหนักวันนี้</CardTitle>
        <div>
          <Label>น้ำหนัก (kg)</Label>
          <Input
            inputMode="decimal"
            placeholder="เช่น 65.5"
            value={kg}
            onChange={(e) => setKg(e.target.value)}
          />
        </div>
        {saveError && <Alert variant="error">{saveError}</Alert>}
        <Button type="button" disabled={saving} onClick={() => void saveWeight()}>
          {saving ? "กำลังบันทึก…" : "บันทึกน้ำหนัก"}
        </Button>
      </Card>

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && items.length === 0 ? <DataLoading label="กำลังโหลดน้ำหนัก…" /> : null}

      {items.length === 0 && !loading ? (
        <EmptyState
          title="ยังไม่มีบันทึกน้ำหนัก"
          description="กรอกด้านบนแล้วกดบันทึก หรือพิมพ์ /น้ำหนัก 65.5 ในแชทส่วนตัวกับบอท"
        />
      ) : (
        <>
          <Card className="flex flex-col gap-2 border-0 bg-[var(--foam)]">
            <CardTitle>ล่าสุด</CardTitle>
            <p className="text-3xl font-semibold text-emerald-950">
              {latest ? `${latest.weightKg} kg` : "—"}
            </p>
            {delta ? (
              <p
                className={
                  delta.startsWith("ลด")
                    ? "text-sm font-medium text-emerald-800"
                    : delta.startsWith("เพิ่ม")
                      ? "text-sm font-medium text-amber-800"
                      : "text-sm text-stone-600"
                }
              >
                {delta}
              </p>
            ) : null}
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
            {items.slice(0, 8).map((w, i) => {
              const newer = items[i - 1];
              const cur = Number(w.weightKg);
              const nxt = newer ? Number(newer.weightKg) : null;
              let rowDelta: string | null = null;
              if (nxt != null && !Number.isNaN(cur) && !Number.isNaN(nxt)) {
                const d = Math.round((nxt - cur) * 10) / 10;
                if (d < 0) rowDelta = `ลด ${Math.abs(d)}`;
                else if (d > 0) rowDelta = `เพิ่ม ${d}`;
                else rowDelta = "เท่าเดิม";
              }
              return (
                <li
                  key={w.loggedAt}
                  className="flex items-center justify-between rounded-2xl border border-emerald-100/80 bg-white/80 px-3 py-2.5"
                >
                  <span>{toThaiDisplay(w.loggedAt)}</span>
                  <span className="font-medium">
                    {w.weightKg} kg
                    {rowDelta ? (
                      <span className="ml-2 text-xs font-normal text-stone-500">{rowDelta}</span>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </main>
  );
}
