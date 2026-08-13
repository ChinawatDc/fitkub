"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { toThaiDisplay } from "@/lib/thai-date";

type ExerciseItem = {
  id: string;
  activityName: string | null;
  activityType: string | null;
  caloriesBurned: string | null;
  durationMin: string | null;
  loggedAt: string;
  isConfirmed: boolean;
};

export default function LiffExercisePage() {
  const { ready, error, authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<ExerciseItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchAuthed(
          "/api/exercise-logs?days=14",
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        if (!cancelled) setItems(data.items || []);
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
  }, [ready, authHeaders, reLogin]);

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
      <PageHeader
        title="ออกกำลัง"
        subtitle="พิมพ์ /ออกกำลังรูป ในแชท OA แล้วส่งรูปหน้าจอ"
      />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && items.length === 0 ? <DataLoading label="กำลังโหลด…" /> : null}

      {items.length === 0 && !loading ? (
        <EmptyState
          title="ยังไม่มีบันทึกออกกำลัง"
          description="ในแชทส่วนตัวกับบอท: พิมพ์ /ออกกำลังรูป แล้วส่งรูปจอเครื่องหรือแอป"
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <Card className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <p className="font-medium text-stone-900">
                    {item.activityName || "กำลังวิเคราะห์…"}
                  </p>
                  <p className="text-xs text-stone-500">
                    {item.activityType || "—"} · เผา ~{item.caloriesBurned ?? "?"} kcal
                    {item.durationMin ? ` · ${item.durationMin} นาที` : ""}
                    {item.loggedAt ? ` · ${toThaiDisplay(item.loggedAt)}` : ""}
                  </p>
                  <Badge variant={item.isConfirmed ? "confirmed" : "estimate"}>
                    {item.isConfirmed ? "ยืนยันแล้ว" : "ประมาณการ"}
                  </Badge>
                </div>
                <Link
                  href={`/liff/exercise/${item.id}/edit`}
                  className="shrink-0 text-sm font-medium text-emerald-800 underline"
                >
                  แก้ / ลบ
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
