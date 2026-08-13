"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

type PlanRow = {
  planDate: string;
  calorieBudget: string | null;
  caloriesEaten: number;
  caloriesBurned?: number;
  remaining: number | null;
};

function PlansListInner() {
  const { ready, error, authHeaders, reLogin } = useLiff();
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const [items, setItems] = useState<PlanRow[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetchAuthed(
          `/api/plans?page=${page}`,
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        if (!cancelled) {
          setItems(data.items || []);
          setTotalPages(data.totalPages || 1);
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
  }, [ready, page, authHeaders, reLogin]);

  if (error) {
    return <Alert variant="error">{error}</Alert>;
  }
  if (!ready) {
    return <LiffInitLoading />;
  }

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="แผน" subtitle="ประวัติรายวัน" />
      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading ? (
        <DataLoading label="กำลังโหลดแผน…" />
      ) : items.length === 0 ? (
        <p className="text-sm text-stone-600">
          ยังไม่มีแผน —{" "}
          <Link href="/liff/onboarding" className="text-emerald-800 underline">
            ตั้งโปรไฟล์
          </Link>
        </p>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-emerald-900/10 bg-[var(--foam)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-900/10 text-xs text-stone-500">
                <th className="px-3 py-2 font-medium">วันที่</th>
                <th className="px-2 py-2 text-right font-medium">กิน</th>
                <th className="px-2 py-2 text-right font-medium">เผา</th>
                <th className="px-2 py-2 text-right font-medium">แคลอรี/วัน</th>
                <th className="px-3 py-2 text-right font-medium">เหลือ</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row, i) => (
                <tr
                  key={row.planDate}
                  className="stagger-row border-b border-emerald-900/5 last:border-0"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/liff/plans/${row.planDate}`}
                      className="pressable font-medium text-emerald-950 underline-offset-2 hover:underline"
                    >
                      {isoToThaiDisplay(row.planDate)}
                    </Link>
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{row.caloriesEaten}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">{row.caloriesBurned ?? 0}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums">
                    {row.calorieBudget != null ? Math.round(Number(row.calorieBudget)) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {row.remaining != null ? row.remaining : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="secondary"
            className="w-auto px-4"
            disabled={page <= 1 || loading}
            onClick={() => router.push(`/liff/plans?page=${page - 1}`)}
          >
            ก่อนหน้า
          </Button>
          <p className="text-sm text-stone-600">
            หน้า {page} / {totalPages}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="w-auto px-4"
            disabled={page >= totalPages || loading}
            onClick={() => router.push(`/liff/plans?page=${page + 1}`)}
          >
            ถัดไป
          </Button>
        </div>
      ) : null}
    </main>
  );
}

export default function PlansPage() {
  return (
    <Suspense fallback={<DataLoading label="…" />}>
      <PlansListInner />
    </Suspense>
  );
}
