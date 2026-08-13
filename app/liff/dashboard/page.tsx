"use client";

import Link from "next/link";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useDashboardSummary, useProfile } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import {
  eatingStyleLabel,
  mealTypeLabel,
  parseSuggestedPlan,
} from "@/lib/nutrition/tdee";
import { isoToThaiDisplay } from "@/lib/thai-date";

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

  const budget = summary?.plan?.calorieBudget ? Number(summary.plan.calorieBudget) : null;
  const eaten = summary ? Math.round(summary.caloriesToday) : 0;
  const remaining = budget != null ? Math.round(budget - eaten) : null;
  const pct = budget && budget > 0 ? (eaten / budget) * 100 : 0;
  const suggested = parseSuggestedPlan(summary?.plan?.suggestedMeals);

  const metaParts: string[] = [];
  if (summary?.planDate) metaParts.push(isoToThaiDisplay(summary.planDate));
  if (userProfile?.eatingStyle) metaParts.push(eatingStyleLabel(userProfile.eatingStyle));
  if (suggested.ifWindow) {
    metaParts.push(
      `IF ${suggested.ifWindow.protocol} ${suggested.ifWindow.start}–${suggested.ifWindow.end}`,
    );
  }

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="วันนี้" subtitle={profile?.displayName} />

      {loadError && <Alert variant="error">{loadError}</Alert>}

      {loading && !summary ? (
        <DataLoading label="กำลังโหลดสรุปวันนี้…" />
      ) : (
        <section className="anim-in overflow-hidden rounded-2xl border border-emerald-900/10 bg-[var(--foam)]">
          <p className="border-b border-emerald-900/10 px-4 py-2 text-xs tracking-wide text-stone-500">
            {metaParts.join(" · ") || "—"}
          </p>

          <div className="grid grid-cols-3 gap-px bg-emerald-900/10">
            <div className="bg-[var(--foam)] px-3 py-4 text-center">
              <p className="text-[10px] uppercase tracking-wider text-stone-500">กิน</p>
              <p className="number-ticker mt-1 text-2xl font-semibold text-emerald-950">
                {summary ? eaten : "—"}
              </p>
            </div>
            <div className="bg-[var(--foam)] px-3 py-4 text-center">
              <p className="text-[10px] uppercase tracking-wider text-stone-500">งบ</p>
              <p className="number-ticker mt-1 text-2xl font-semibold text-emerald-950">
                {budget != null ? Math.round(budget) : "—"}
              </p>
            </div>
            <div className="bg-[var(--foam)] px-3 py-4 text-center">
              <p className="text-[10px] uppercase tracking-wider text-stone-500">เหลือ</p>
              <p className="number-ticker mt-1 text-2xl font-semibold text-emerald-950">
                {remaining != null ? remaining : "—"}
              </p>
            </div>
          </div>

          <div className="space-y-3 px-4 py-4">
            {budget != null && budget > 0 ? <Progress value={pct} /> : null}
            <p className="text-xs text-stone-500">
              ค่าโภชนาการเป็นประมาณการ —{" "}
              <Link href="/liff/food" className="pressable text-emerald-800 underline-offset-2 hover:underline">
                แก้ในรายการอาหาร
              </Link>
            </p>
          </div>

          {suggested.meals.length > 0 ? (
            <div className="border-t border-emerald-900/10">
              <p className="px-4 py-2 text-xs font-medium uppercase tracking-wider text-emerald-900">
                มื้อแนะนำ
              </p>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-y border-emerald-900/10 text-xs text-stone-500">
                    <th className="px-4 py-2 font-medium">มื้อ</th>
                    <th className="px-2 py-2 font-medium">รายการ</th>
                    <th className="px-4 py-2 text-right font-medium">kcal</th>
                  </tr>
                </thead>
                <tbody>
                  {suggested.meals.map((m, i) => (
                    <tr
                      key={`${m.meal_type}-${m.calories}-${i}`}
                      className="stagger-row border-b border-emerald-900/5 last:border-0"
                      style={{ animationDelay: `${i * 40}ms` }}
                    >
                      <td className="whitespace-nowrap px-4 py-2.5 text-emerald-950">
                        {mealTypeLabel(m.meal_type)}
                        {m.suggested_time ? (
                          <span className="block text-[10px] text-stone-450 text-stone-500">
                            {m.suggested_time}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-2 py-2.5 text-stone-700">{m.suggestion}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-emerald-950">
                        {m.calories}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {suggested.workouts.length > 0 ? (
            <div className="border-t border-emerald-900/10">
              <p className="px-4 py-2 text-xs font-medium uppercase tracking-wider text-emerald-900">
                ออกกำลัง
              </p>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-y border-emerald-900/10 text-xs text-stone-500">
                    <th className="px-4 py-2 font-medium">รายการ</th>
                    <th className="px-2 py-2 font-medium">รายละเอียด</th>
                    <th className="px-4 py-2 text-right font-medium">นาที</th>
                  </tr>
                </thead>
                <tbody>
                  {suggested.workouts.map((w, i) => (
                    <tr
                      key={`${w.title}-${w.minutes}-${i}`}
                      className="stagger-row border-b border-emerald-900/5 last:border-0"
                      style={{ animationDelay: `${i * 40}ms` }}
                    >
                      <td className="px-4 py-2.5 text-emerald-950">{w.title}</td>
                      <td className="px-2 py-2.5 text-stone-700">{w.detail}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{w.minutes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {!summary?.plan ? (
            <p className="border-t border-emerald-900/10 px-4 py-3 text-sm text-stone-500">
              ยังไม่มีแผนวันนี้ —{" "}
              <Link href="/liff/onboarding" className="text-emerald-800 underline-offset-2 hover:underline">
                ตั้งโปรไฟล์
              </Link>
            </p>
          ) : null}
        </section>
      )}

      <Link
        href="/liff/food"
        className="pressable rounded-2xl border border-emerald-900/10 bg-white/80 px-4 py-3 text-sm font-medium text-emerald-900"
      >
        ดูอาหารวันนี้
      </Link>
      <Link
        href="/liff/profile"
        className="pressable rounded-2xl border border-emerald-900/10 bg-white/80 px-4 py-3 text-sm font-medium text-emerald-900"
      >
        ขอรายงาน PDF
      </Link>
    </main>
  );
}
