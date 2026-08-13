"use client";

import Link from "next/link";
import { EmptyState } from "@/components/liff/empty-state";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { useDashboardSummary, useProfile } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";

const activityLabel: Record<string, string> = {
  sedentary: "นั่งทำงานเป็นหลัก",
  light: "ออกกำลังเบา ๆ",
  moderate: "ปานกลาง",
  active: "หนัก",
  very_active: "หนักมาก",
};

export default function LiffProfilePage() {
  const { ready, error, profile: lineProfile } = useLiff();
  const { profile, error: loadError, loading } = useProfile();
  const { summary } = useDashboardSummary();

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

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="ฉัน" subtitle={lineProfile?.displayName} />

      {loadError && <Alert variant="error">{loadError}</Alert>}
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
