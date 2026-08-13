"use client";

import Link from "next/link";
import { EmptyState } from "@/components/liff/empty-state";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useDashboardSummary } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

export default function LiffDashboardPage() {
  const { ready, error, profile } = useLiff();
  const { summary, error: loadError, loading } = useDashboardSummary();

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

  const budget = summary?.plan?.calorieBudget ? Number(summary.plan.calorieBudget) : null;
  const eaten = summary ? Math.round(summary.caloriesToday) : 0;
  const pct = budget && budget > 0 ? (eaten / budget) * 100 : 0;

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="FitKub" subtitle={profile?.displayName} />

      {loadError && <Alert variant="error">{loadError}</Alert>}

      {loading && !summary ? (
        <p className="text-sm text-stone-500">กำลังโหลดสรุปวันนี้…</p>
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
          {budget != null && budget > 0 ? <Progress value={pct} /> : null}
          {summary?.plan?.summaryText ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700">
              {summary.plan.summaryText}
            </p>
          ) : (
            <p className="text-sm text-stone-500">
              ยังไม่มีแผนเช้า — จะได้รับผ่าน LINE หลังตั้งโปรไฟล์ครบ
            </p>
          )}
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
