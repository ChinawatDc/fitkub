"use client";

import Link from "next/link";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useDashboardSummary, useProfile } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import {
  caloriePresetLabel,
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
  const pct = budget && budget > 0 ? (eaten / budget) * 100 : 0;
  const suggested = parseSuggestedPlan(summary?.plan?.suggestedMeals);

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="FitKub" subtitle={profile?.displayName} />

      {loadError && <Alert variant="error">{loadError}</Alert>}

      {loading && !summary ? (
        <DataLoading label="กำลังโหลดสรุปวันนี้…" />
      ) : (
        <Card className="anim-in flex flex-col gap-4 border-0 bg-[var(--foam)]">
          <div className="flex flex-col gap-1">
            <CardTitle>วันนี้ ({summary?.planDate ? isoToThaiDisplay(summary.planDate) : "—"})</CardTitle>
            <CardDescription>แคลอรี่ที่กินเทียบกับงบประมาณ</CardDescription>
          </div>
          <p className="text-3xl font-semibold text-emerald-950">
            {summary ? eaten : "—"}{" "}
            <span className="text-base font-normal text-stone-600">
              / {summary?.plan?.calorieBudget ?? "—"} kcal
            </span>
          </p>
          {summary?.plan?.tdee ? (
            <CardDescription>
              TDEE ≈ {summary.plan.tdee} kcal
              {userProfile?.calorieGoalPreset
                ? ` · ${caloriePresetLabel(userProfile.calorieGoalPreset)}`
                : ""}
            </CardDescription>
          ) : null}
          {userProfile?.eatingStyle || suggested.ifWindow ? (
            <CardDescription>
              {userProfile?.eatingStyle
                ? eatingStyleLabel(userProfile.eatingStyle)
                : suggested.eatingStyle
                  ? eatingStyleLabel(suggested.eatingStyle)
                  : ""}
              {suggested.ifWindow
                ? ` · IF ${suggested.ifWindow.protocol} ${suggested.ifWindow.start}–${suggested.ifWindow.end}`
                : ""}
            </CardDescription>
          ) : null}
          {budget != null && budget > 0 ? <Progress value={pct} /> : null}

          {suggested.meals.length > 0 ? (
            <div className="flex flex-col gap-2 border-t border-emerald-100/80 pt-3">
              <p className="text-sm font-medium text-emerald-900">แนะนำมื้อ (ประมาณการ)</p>
              <ul className="flex flex-col gap-1.5 text-sm text-stone-700">
                {suggested.meals.map((m) => (
                  <li key={`${m.meal_type}-${m.calories}-${m.suggested_time || ""}`}>
                    {mealTypeLabel(m.meal_type)}
                    {m.suggested_time ? ` ${m.suggested_time}` : ""}: {m.suggestion} (~
                    {m.calories} kcal)
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {suggested.workouts.length > 0 ? (
            <div className="flex flex-col gap-2 border-t border-emerald-100/80 pt-3">
              <p className="text-sm font-medium text-emerald-900">แนะนำออกกำลังกาย</p>
              <ul className="flex flex-col gap-1.5 text-sm text-stone-700">
                {suggested.workouts.map((w) => (
                  <li key={`${w.title}-${w.minutes}`}>
                    {w.title} ({w.minutes} นาที) — {w.detail}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {!summary?.plan ? (
            <p className="text-sm text-stone-500">
              ยังไม่มีแผนวันนี้ — ตั้งโปรไฟล์ให้ครบแล้วระบบจะสร้างทันที และส่งการ์ดในกลุ่ม หรือรอครอนเช้า 06:30
            </p>
          ) : null}
        </Card>
      )}

      <div className="flex flex-col gap-3">
        <Link
          href="/liff/food"
          className="rounded-2xl border border-emerald-100/80 bg-white/80 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          ดูอาหารวันนี้ →
        </Link>
        <EmptyState
          title="บันทึกมื้อผ่าน LINE"
          description="ส่งรูปอาหารในกลุ่มที่ active เพื่อให้ AI ประมาณแคล (แก้ได้ทีหลัง)"
        />
      </div>
    </main>
  );
}
