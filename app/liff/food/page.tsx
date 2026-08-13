"use client";

import Link from "next/link";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useFoodLogs } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import { toThaiDisplay } from "@/lib/thai-date";

const mealLabel: Record<string, string> = {
  breakfast: "เช้า",
  lunch: "กลางวัน",
  dinner: "เย็น",
  snack: "ของว่าง",
};

export default function LiffFoodPage() {
  const { ready, error } = useLiff();
  const { items, error: loadError, loading } = useFoodLogs(7);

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

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="อาหาร" subtitle="ย้อนหลัง 7 วัน · แตะแก้หรือลบมื้อที่ผิด" />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && items.length === 0 ? <DataLoading label="กำลังโหลดรายการอาหาร…" /> : null}

      {items.length === 0 && !loading ? (
        <EmptyState
          title="ยังไม่มี log อาหาร"
          description="ส่งรูปอาหารในกลุ่ม LINE หรือแชทส่วนตัวกับบอทได้เลย"
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((f) => (
            <li key={f.id}>
              <Card className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <p className="font-medium text-stone-900">{f.foodName || "กำลังวิเคราะห์…"}</p>
                  <p className="text-xs text-stone-500">
                    {mealLabel[f.mealType || ""] || f.mealType || "—"} · ~{f.calories ?? "?"} kcal
                    {f.loggedAt ? ` · ${toThaiDisplay(f.loggedAt)}` : ""}
                  </p>
                  <Badge variant={f.isConfirmed ? "confirmed" : "estimate"}>
                    {f.isConfirmed ? "ยืนยันแล้ว" : "ประมาณการ"}
                  </Badge>
                </div>
                <Link
                  href={`/liff/food/${f.id}/edit`}
                  className="shrink-0 text-sm font-medium text-emerald-800 underline"
                >
                  แก้ / ลบ
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
