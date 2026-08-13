"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useDashboardSummary, useProfile } from "@/lib/liff/use-dashboard-data";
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
  const [prefs, setPrefs] = useState<{
    dailyPlanEnabled: boolean;
    habitPingEnabled: boolean;
    weeklySummaryEnabled: boolean;
  } | null>(null);
  const [habitBusy, setHabitBusy] = useState(false);
  const [habitMsg, setHabitMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function loadHabits() {
      const [habitRes, prefRes] = await Promise.all([
        fetchAuthed("/api/habit-logs?days=14", { headers: authHeaders() }, authHeaders, reLogin),
        fetchAuthed(
          "/api/notification-prefs",
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        ),
      ]);
      if (habitRes && !cancelled) {
        const data = await habitRes.json();
        if (habitRes.ok) setHabits(data.items || []);
      }
      if (prefRes && !cancelled) {
        const data = await prefRes.json();
        if (prefRes.ok) setPrefs(data.prefs);
      }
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
      const next = !(profile.habitPingEnabled ?? true);
      const res = await fetchAuthed(
        "/api/notification-prefs",
        {
          method: "PUT",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ habitPingEnabled: next }),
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

  async function togglePref(key: "dailyPlanEnabled" | "weeklySummaryEnabled", value: boolean) {
    setHabitBusy(true);
    setHabitMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/notification-prefs",
        {
          method: "PUT",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ [key]: value }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "save failed");
      setPrefs(data.prefs);
      setHabitMsg("บันทึกการแจ้งเตือนแล้ว");
    } catch (e) {
      setHabitMsg(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setHabitBusy(false);
    }
  }

  async function exportMonth() {
    setHabitBusy(true);
    setHabitMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/export/monthly",
        {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "export failed");
      if (data.url) window.open(data.url, "_blank");
      setHabitMsg("สร้างไฟล์สรุปเดือนนี้แล้ว (ลิงก์หมดอายุเร็ว)");
    } catch (e) {
      setHabitMsg(e instanceof Error ? e.message : "ส่งออกไม่สำเร็จ");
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
        <LiffInitLoading />
      </main>
    );
  }

  const completed = Boolean(profile?.onboardingCompleted);
  const pingOn = prefs?.habitPingEnabled ?? profile?.habitPingEnabled ?? true;

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="ฉัน" subtitle={lineProfile?.displayName} />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {habitMsg && <Alert variant="info">{habitMsg}</Alert>}
      {loading ? <DataLoading label="กำลังโหลดโปรไฟล์…" /> : null}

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
              {profile.calorieGoalPreset ? (
                <CardDescription>
                  พรีเซ็ต: {caloriePresetLabel(profile.calorieGoalPreset)}
                </CardDescription>
              ) : null}
              {profile.eatingStyle ? (
                <CardDescription>
                  แบบกิน: {eatingStyleLabel(profile.eatingStyle)}
                  {profile.eatingStyle === "if" && profile.ifWindowStart
                    ? ` · IF ${profile.ifProtocol || "16:8"} ${String(profile.ifWindowStart).slice(0, 5)}–${addHoursToTime(String(profile.ifWindowStart).slice(0, 5), ifEatingHours((profile.ifProtocol as IfProtocol) || "16:8"))}`
                    : ""}
                </CardDescription>
              ) : null}
              {profile.exerciseFrequency || profile.exerciseTypes?.length ? (
                <CardDescription>
                  ออกกำลัง: {exerciseFrequencyLabel(profile.exerciseFrequency)} ·{" "}
                  {exerciseTypesLabel(profile.exerciseTypes)}
                </CardDescription>
              ) : null}
            </div>
          ) : null}
        </Card>
      ) : null}

      {completed ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>การแจ้งเตือน</CardTitle>
          <CardDescription>แผนเช้า (1:1) · นิสัยเย็น · สรุปสัปดาห์</CardDescription>
          <Button
            type="button"
            variant="secondary"
            disabled={habitBusy}
            onClick={() =>
              void togglePref("dailyPlanEnabled", !(prefs?.dailyPlanEnabled ?? true))
            }
          >
            {(prefs?.dailyPlanEnabled ?? true) ? "ปิดแผนเช้า" : "เปิดแผนเช้า"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={habitBusy || loading}
            onClick={() => void toggleHabitPing()}
          >
            {pingOn ? "ปิด ping เย็น" : "เปิด ping เย็น"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={habitBusy}
            onClick={() =>
              void togglePref("weeklySummaryEnabled", !(prefs?.weeklySummaryEnabled ?? true))
            }
          >
            {(prefs?.weeklySummaryEnabled ?? true) ? "ปิดสรุปสัปดาห์" : "เปิดสรุปสัปดาห์"}
          </Button>
        </Card>
      ) : null}

      {completed ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>นิสัยตอนเย็น</CardTitle>
          <CardDescription>
            ตอบใน LINE: /น้ำ 8 · /นอน 7 · /ออกกำลัง 30
          </CardDescription>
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

      {completed ? (
        <Card className="flex flex-col gap-3">
          <CardTitle>ส่งออกเดือนนี้</CardTitle>
          <CardDescription>ไฟล์ข้อความสรุปใน R2 (presigned สั้น)</CardDescription>
          <Button type="button" disabled={habitBusy} onClick={() => void exportMonth()}>
            ดาวน์โหลดสรุป
          </Button>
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
