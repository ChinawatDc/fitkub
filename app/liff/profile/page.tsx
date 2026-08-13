"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/liff/empty-state";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useDashboardSummary, useProfile } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import { toThaiDisplay } from "@/lib/thai-date";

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
  const { profile, error: loadError, loading, reload } = useProfile();
  const { summary } = useDashboardSummary();
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [habitBusy, setHabitBusy] = useState(false);
  const [habitMsg, setHabitMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function loadHabits() {
      const res = await fetchAuthed(
        "/api/habit-logs?days=14",
        { headers: authHeaders() },
        authHeaders,
        reLogin,
      );
      if (!res || cancelled) return;
      const data = await res.json();
      if (res.ok && !cancelled) setHabits(data.items || []);
    }
    void loadHabits();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders, reLogin]);

  async function toggleHabitPing() {
    if (!profile) return;
    setHabitBusy(true);
    setHabitMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/profile",
        {
          method: "PUT",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({
            habitPingEnabled: !(profile.habitPingEnabled ?? true),
          }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "save failed");
      await reload();
      setHabitMsg("บันทึกการแจ้งเตือนนิสัยแล้ว");
    } catch (e) {
      setHabitMsg(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setHabitBusy(false);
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
        <p className="text-stone-500">กำลังเข้าสู่ระบบ…</p>
      </main>
    );
  }

  const completed = Boolean(profile?.onboardingCompleted);
  const pingOn = profile?.habitPingEnabled ?? true;

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="ฉัน" subtitle={lineProfile?.displayName} />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {habitMsg && <Alert variant="info">{habitMsg}</Alert>}
      {loading ? (
        <p className="text-sm text-stone-500">กำลังโหลดโปรไฟล์…</p>
      ) : null}

      {!loading && !profile ? (
        <EmptyState
          title="ยังไม่ได้ตั้งโปรไฟล์"
          description="กรอกส่วนสูง น้ำหนัก และเป้าหมายเพื่อคำนวณงบแคล"
        />
      ) : null}

      {!loading && profile ? (
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <CardTitle>เป้าหมาย</CardTitle>
            <Badge variant={completed ? "confirmed" : "estimate"}>
              {completed ? "ตั้งค่าแล้ว" : "ยังไม่ครบ"}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex flex-col gap-1">
              <span className="text-stone-500">น้ำหนักปัจจุบัน</span>
              <span className="font-medium">{profile.currentWeightKg ?? "—"} kg</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-stone-500">เป้า</span>
              <span className="font-medium">{profile.targetWeightKg ?? "—"} kg</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-stone-500">ส่วนสูง</span>
              <span className="font-medium">{profile.heightCm ?? "—"} cm</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-stone-500">กิจกรรม</span>
              <span className="font-medium">
                {activityLabel[profile.activityLevel || ""] || profile.activityLevel || "—"}
              </span>
            </div>
          </div>
          {summary?.plan?.tdee || summary?.plan?.calorieBudget ? (
            <div className="flex flex-col gap-1 border-t border-stone-100 pt-3 text-sm">
              <CardDescription>
                TDEE ≈ {summary.plan?.tdee ?? "—"} · งบวันนี้{" "}
                {summary.plan?.calorieBudget ?? "—"} kcal
              </CardDescription>
            </div>
          ) : null}
        </Card>
      ) : null}

      {completed ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>นิสัยตอนเย็น</CardTitle>
          <CardDescription>
            ตอบใน LINE: /น้ำ 8 · /นอน 7 · /ออกกำลัง 30
          </CardDescription>
          <Button
            type="button"
            variant="secondary"
            disabled={habitBusy || loading}
            onClick={() => void toggleHabitPing()}
          >
            {pingOn ? "ปิด ping เย็น" : "เปิด ping เย็น"}
          </Button>
          <ul className="flex flex-col gap-2 text-sm">
            {habits.slice(0, 12).map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between rounded-2xl border border-emerald-100/80 px-3 py-2"
              >
                <span>
                  {habitLabel[h.habitType] || h.habitType} · {h.value ?? "—"}
                  {h.note ? ` (${h.note})` : ""}
                </span>
                <span className="text-xs text-stone-500">{toThaiDisplay(h.loggedAt)}</span>
              </li>
            ))}
            {habits.length === 0 ? (
              <p className="text-stone-500">ยังไม่มีบันทึกนิสัย</p>
            ) : null}
          </ul>
        </Card>
      ) : null}

      {!loading ? (
        <Link href="/liff/onboarding" className="block">
          <Button type="button">{completed ? "แก้ไขโปรไฟล์" : "ตั้งค่าโปรไฟล์"}</Button>
        </Link>
      ) : (
        <Button type="button" disabled>
          กำลังโหลด…
        </Button>
      )}
    </main>
  );
}
