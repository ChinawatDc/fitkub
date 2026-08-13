"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useDashboardHome } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import {
  addHoursToTime,
  caloriePresetLabel,
  eatingStyleLabel,
  exerciseFrequencyLabel,
  exerciseTypesLabel,
  ifEatingHours,
  type IfProtocol,
} from "@/lib/nutrition/tdee";
import { isoToThaiDisplay } from "@/lib/thai-date";
import { bangkokDateKey } from "@/lib/utils";

const activityLabel: Record<string, string> = {
  sedentary: "นั่งทำงานเป็นหลัก",
  light: "ออกกำลังเบา ๆ",
  moderate: "ปานกลาง",
  active: "หนัก",
  very_active: "หนักมาก",
};

const habitLabel: Record<string, string> = {
  water: "น้ำ",
  sleep: "นอน",
  workout: "ออกกำลัง",
};

type HabitItem = {
  id: string;
  habitType: string;
  value: string | null;
  note: string | null;
  loggedAt: string;
};

export default function LiffProfilePage() {
  const { ready, error, profile: lineProfile, authHeaders, reLogin } = useLiff();
  const { profile, summary, error: loadError, loading } = useDashboardHome();
  const [habits, setHabits] = useState<HabitItem[]>([]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function loadHabits() {
      const habitRes = await fetchAuthed(
        "/api/habit-logs?days=14",
        { headers: authHeaders() },
        authHeaders,
        reLogin,
      );
      if (habitRes && !cancelled) {
        const data = await habitRes.json();
        if (habitRes.ok) setHabits(data.items || []);
      }
    }
    void loadHabits();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders, reLogin]);

  const habitsByDay = useMemo(() => {
    const map = new Map<string, HabitItem[]>();
    for (const h of habits) {
      const day = bangkokDateKey(h.loggedAt);
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(h);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [habits]);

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

  const completed = Boolean(profile?.onboardingCompleted);

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="ฉัน" subtitle={lineProfile?.displayName} />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading ? <DataLoading label="กำลังโหลดโปรไฟล์…" /> : null}

      {!loading && !profile ? (
        <EmptyState
          title="ยังไม่ได้ตั้งโปรไฟล์"
          description="กรอกส่วนสูง น้ำหนัก และเป้าหมายเพื่อคำนวณแคลอรี/วัน"
        />
      ) : null}

      {!loading && profile ? (
        <section className="overflow-hidden rounded-2xl border border-emerald-900/10 bg-[var(--foam)]">
          <div className="flex items-center justify-between border-b border-emerald-900/10 px-4 py-3">
            <p className="text-sm font-semibold text-emerald-950">เป้าหมาย</p>
            <Badge variant={completed ? "confirmed" : "estimate"}>
              {completed ? "ตั้งค่าแล้ว" : "ยังไม่ครบ"}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-px bg-emerald-900/10">
            <div className="bg-[var(--foam)] px-4 py-4">
              <p className="text-[10px] uppercase tracking-wider text-stone-500">ปัจจุบัน</p>
              <p className="mt-1 text-3xl font-semibold text-emerald-950">
                {profile.currentWeightKg ?? "—"}
              </p>
              <p className="text-xs text-stone-500">kg</p>
            </div>
            <div className="bg-[var(--foam)] px-4 py-4">
              <p className="text-[10px] uppercase tracking-wider text-stone-500">เป้า</p>
              <p className="mt-1 text-3xl font-semibold text-emerald-950">
                {profile.targetWeightKg ?? "—"}
              </p>
              <p className="text-xs text-stone-500">kg</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-px border-t border-emerald-900/10 bg-emerald-900/10">
            <div className="bg-[var(--foam)] px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-stone-500">แคลอรี/วัน</p>
              <p className="mt-1 text-xl font-semibold text-emerald-950">
                {summary?.plan?.calorieBudget
                  ? Math.round(Number(summary.plan.calorieBudget))
                  : "—"}
              </p>
            </div>
            <div className="bg-[var(--foam)] px-4 py-3">
              <p className="text-[10px] uppercase tracking-wider text-stone-500">TDEE</p>
              <p className="mt-1 text-xl font-semibold text-emerald-950">
                {summary?.plan?.tdee ? Math.round(Number(summary.plan.tdee)) : "—"}
              </p>
            </div>
          </div>
          <div className="space-y-1 border-t border-emerald-900/10 px-4 py-3 text-sm text-stone-600">
            <p>
              ส่วนสูง {profile.heightCm ?? "—"} cm ·{" "}
              {activityLabel[profile.activityLevel || ""] || profile.activityLevel || "—"}
            </p>
            {profile.calorieGoalPreset ? (
              <p>พรีเซ็ต: {caloriePresetLabel(profile.calorieGoalPreset)}</p>
            ) : null}
            {profile.eatingStyle ? (
              <p>
                แบบกิน: {eatingStyleLabel(profile.eatingStyle)}
                {profile.eatingStyle === "if" && profile.ifWindowStart
                  ? ` · IF ${profile.ifProtocol || "16:8"} ${String(profile.ifWindowStart).slice(0, 5)}–${addHoursToTime(String(profile.ifWindowStart).slice(0, 5), ifEatingHours((profile.ifProtocol as IfProtocol) || "16:8"))}`
                  : ""}
              </p>
            ) : null}
            {profile.exerciseFrequency || profile.exerciseTypes?.length ? (
              <p>
                ออกกำลัง: {exerciseFrequencyLabel(profile.exerciseFrequency)} ·{" "}
                {exerciseTypesLabel(profile.exerciseTypes)}
              </p>
            ) : null}
          </div>
          <div className="border-t border-emerald-900/10 p-4">
            <Link
              href="/liff/onboarding"
              className="inline-flex w-full items-center justify-center rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-800"
            >
              {completed ? "แก้ไขโปรไฟล์" : "ตั้งโปรไฟล์"}
            </Link>
          </div>
        </section>
      ) : null}

      <Card className="flex flex-col gap-2 p-4">
        <p className="text-sm font-semibold text-emerald-950">สมาชิกภาพ</p>
        <CardDescription>โอนมือแล้วอัปโหลดสลิป — แอดมินเปิดแผนให้</CardDescription>
        <Link
          href="/liff/billing"
          className="inline-flex w-full items-center justify-center rounded-2xl border border-emerald-800/20 bg-white px-4 py-3 text-sm font-medium text-emerald-950"
        >
          อัปเกรดแผน / ส่งสลิป
        </Link>
      </Card>

      {completed ? (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-sm font-semibold text-emerald-950">นิสัยตอนเย็น</h2>
            <p className="mt-1 text-xs text-stone-500">
              ตอบในแชทส่วนตัว: /น้ำ 8 · /นอน 7 · /ออกกำลัง 30
            </p>
          </div>
          {habitsByDay.length === 0 ? (
            <Card className="p-4">
              <CardDescription>ยังไม่มีบันทึกนิสัย</CardDescription>
            </Card>
          ) : (
            habitsByDay.slice(0, 7).map(([day, dayHabits]) => (
              <div key={day} className="overflow-hidden rounded-2xl border border-emerald-100/80">
                <p className="border-b border-emerald-100/80 bg-[var(--foam)] px-3 py-2 text-xs font-medium text-emerald-900">
                  {isoToThaiDisplay(day)}
                </p>
                <div className="grid grid-cols-3 gap-px bg-emerald-900/10">
                  {(["water", "sleep", "workout"] as const).map((type) => {
                    const hit = dayHabits.find((h) => h.habitType === type);
                    return (
                      <div key={type} className="bg-white px-2 py-3 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-stone-500">
                          {habitLabel[type]}
                        </p>
                        <p className="mt-1 text-lg font-semibold text-emerald-950">
                          {hit?.value ?? "—"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      ) : null}

      {!completed && !loading ? (
        <Link
          href="/liff/onboarding"
          className="inline-flex w-full items-center justify-center rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-medium text-white"
        >
          ไปตั้งโปรไฟล์
        </Link>
      ) : null}
    </main>
  );
}
