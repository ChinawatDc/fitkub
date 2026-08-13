"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLiff } from "@/lib/line/liff";

type Summary = {
  planDate: string;
  caloriesToday: number;
  plan: { calorieBudget?: string | null; tdee?: string | null; summaryText?: string | null } | null;
};

type FoodItem = {
  id: string;
  foodName: string | null;
  calories: string | null;
  mealType: string | null;
  loggedAt: string;
  isConfirmed: boolean;
};

type WeightItem = { loggedAt: string; weightKg: string };

export default function LiffDashboardPage() {
  const { ready, error, authHeaders, profile } = useLiff();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [weights, setWeights] = useState<WeightItem[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    async function load() {
      try {
        const headers = authHeaders();
        const [s, f, w] = await Promise.all([
          fetch("/api/dashboard/summary", { headers }).then((r) => r.json()),
          fetch("/api/food-logs?days=7", { headers }).then((r) => r.json()),
          fetch("/api/weight-logs", { headers }).then((r) => r.json()),
        ]);
        if (s.error) throw new Error(s.error);
        setSummary(s);
        setFoods(f.items || []);
        setWeights((w.items || []).slice().reverse());
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "load failed");
      }
    }
    void load();
  }, [ready, authHeaders]);

  if (error) return <main className="p-6 text-red-600">{error}</main>;
  if (!ready) return <main className="p-6 text-stone-500">กำลังเข้าสู่ระบบ…</main>;

  const maxW = Math.max(...weights.map((x) => Number(x.weightKg)), 1);
  const minW = Math.min(...weights.map((x) => Number(x.weightKg)), maxW);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-4 py-8">
      <header>
        <h1 className="text-2xl font-semibold text-emerald-900">FitKub</h1>
        <p className="text-sm text-stone-600">{profile?.displayName}</p>
      </header>

      {loadError && <p className="text-red-600">{loadError}</p>}

      <section className="rounded-2xl bg-emerald-50 p-4">
        <h2 className="font-medium text-emerald-900">วันนี้ ({summary?.planDate || "—"})</h2>
        <p className="mt-2 text-3xl font-semibold text-emerald-950">
          {summary ? Math.round(summary.caloriesToday) : "—"}{" "}
          <span className="text-base font-normal text-stone-600">
            / {summary?.plan?.calorieBudget ?? "—"} kcal
          </span>
        </p>
        {summary?.plan?.summaryText && (
          <pre className="mt-3 whitespace-pre-wrap text-xs text-stone-700">
            {summary.plan.summaryText}
          </pre>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-medium">อาหารล่าสุด</h2>
          <Link href="/liff/onboarding" className="text-sm text-emerald-800 underline">
            โปรไฟล์
          </Link>
        </div>
        <ul className="space-y-2">
          {foods.map((f) => (
            <li key={f.id} className="rounded-xl border border-stone-200 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{f.foodName || "กำลังวิเคราะห์…"}</p>
                  <p className="text-xs text-stone-500">
                    {f.mealType || "—"} · ~{f.calories ?? "?"} kcal
                    {f.isConfirmed ? " · ยืนยันแล้ว" : " · ประมาณการ"}
                  </p>
                </div>
                <Link
                  href={`/liff/food/${f.id}/edit`}
                  className="text-sm text-emerald-800 underline"
                >
                  แก้
                </Link>
              </div>
            </li>
          ))}
          {foods.length === 0 && (
            <p className="text-sm text-stone-500">ยังไม่มี log — ส่งรูปอาหารในกลุ่ม LINE ได้เลย</p>
          )}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 font-medium">น้ำหนัก</h2>
        {weights.length === 0 ? (
          <p className="text-sm text-stone-500">พิมพ์ `/น้ำหนัก 65.5` ในกลุ่ม LINE</p>
        ) : (
          <div className="flex h-28 items-end gap-1 rounded-xl bg-stone-50 p-3">
            {weights.slice(-14).map((w) => {
              const v = Number(w.weightKg);
              const h =
                maxW === minW ? 50 : ((v - minW) / (maxW - minW)) * 80 + 10;
              return (
                <div key={w.loggedAt} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-emerald-600"
                    style={{ height: `${h}%` }}
                    title={`${w.loggedAt}: ${w.weightKg}`}
                  />
                </div>
              );
            })}
          </div>
        )}
        <ul className="mt-2 space-y-1 text-sm text-stone-700">
          {weights
            .slice()
            .reverse()
            .slice(0, 5)
            .map((w) => (
              <li key={w.loggedAt}>
                {w.loggedAt}: {w.weightKg} kg
              </li>
            ))}
        </ul>
      </section>
    </main>
  );
}
