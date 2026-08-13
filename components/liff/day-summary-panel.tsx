"use client";

import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import {
  eatingStyleLabel,
  mealTypeLabel,
  parseSuggestedPlan,
} from "@/lib/nutrition/tdee";
import { isoToThaiDisplay } from "@/lib/thai-date";

export type DaySummaryPlan = {
  calorieBudget?: string | null;
  tdee?: string | null;
  summaryText?: string | null;
  suggestedMeals?: unknown;
} | null;

type Props = {
  planDate: string;
  caloriesEaten: number;
  caloriesBurned?: number;
  plan: DaySummaryPlan;
  eatingStyle?: string | null;
  foodHref?: string;
  exerciseHref?: string;
};

export function DaySummaryPanel({
  planDate,
  caloriesEaten,
  caloriesBurned = 0,
  plan,
  eatingStyle,
  foodHref = "/liff/food",
  exerciseHref = "/liff/exercise",
}: Props) {
  const budget = plan?.calorieBudget ? Number(plan.calorieBudget) : null;
  const eaten = Math.round(caloriesEaten);
  const burned = Math.round(caloriesBurned);
  const net = eaten - burned;
  const remaining = budget != null ? Math.round(budget - eaten + burned) : null;
  const pct = budget && budget > 0 ? (net / budget) * 100 : 0;
  const suggested = parseSuggestedPlan(plan?.suggestedMeals);

  const metaParts: string[] = [];
  if (planDate) metaParts.push(isoToThaiDisplay(planDate));
  if (eatingStyle) metaParts.push(eatingStyleLabel(eatingStyle));
  if (suggested.ifWindow) {
    metaParts.push(
      `IF ${suggested.ifWindow.protocol} ${suggested.ifWindow.start}–${suggested.ifWindow.end}`,
    );
  }

  return (
    <section className="anim-in overflow-hidden rounded-2xl border border-emerald-900/10 bg-[var(--foam)]">
      <p className="border-b border-emerald-900/10 px-4 py-2 text-xs tracking-wide text-stone-500">
        {metaParts.join(" · ") || "—"}
      </p>

      <div className="grid grid-cols-3 gap-px bg-emerald-900/10">
        <div className="bg-[var(--foam)] px-3 py-4 text-center">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">กิน</p>
          <p className="number-ticker mt-1 text-2xl font-semibold text-emerald-950">{eaten}</p>
        </div>
        <div className="bg-[var(--foam)] px-3 py-4 text-center">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">เผา</p>
          <p className="number-ticker mt-1 text-2xl font-semibold text-emerald-950">{burned}</p>
        </div>
        <div className="bg-[var(--foam)] px-3 py-4 text-center">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">net</p>
          <p className="number-ticker mt-1 text-2xl font-semibold text-emerald-950">{net}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-emerald-900/10 bg-emerald-900/10">
        <div className="bg-[var(--foam)] px-3 py-3 text-center">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">แคลอรี/วัน</p>
          <p className="mt-1 text-lg font-semibold text-emerald-950">
            {budget != null ? Math.round(budget) : "—"}
          </p>
        </div>
        <div className="bg-[var(--foam)] px-3 py-3 text-center">
          <p className="text-[10px] uppercase tracking-wider text-stone-500">เหลือ ≈</p>
          <p className="mt-1 text-lg font-semibold text-emerald-950">
            {remaining != null ? remaining : "—"}
          </p>
        </div>
      </div>

      <div className="space-y-3 px-4 py-4">
        {budget != null && budget > 0 ? <Progress value={Math.max(0, pct)} /> : null}
        <p className="text-xs text-stone-500">
          ค่าโภชนาการ/แคลอรีที่เผาเป็นประมาณการ —{" "}
          <Link
            href={foodHref}
            className="pressable text-emerald-800 underline-offset-2 hover:underline"
          >
            แก้ในอาหาร
          </Link>
          {" · "}
          <Link
            href={exerciseHref}
            className="pressable text-emerald-800 underline-offset-2 hover:underline"
          >
            ออกกำลัง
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
                      <span className="block text-[10px] text-stone-500">{m.suggested_time}</span>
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
            ออกกำลังแนะนำ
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

      {!plan ? (
        <p className="border-t border-emerald-900/10 px-4 py-3 text-sm text-stone-500">
          ยังไม่มีแผนวันนี้ —{" "}
          <Link
            href="/liff/onboarding"
            className="text-emerald-800 underline-offset-2 hover:underline"
          >
            ตั้งโปรไฟล์
          </Link>
        </p>
      ) : null}
    </section>
  );
}
