"use client";

import Link from "next/link";
import { useMemo } from "react";
import { EmptyState } from "@/components/liff/empty-state";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useFoodLogs, type FoodItem } from "@/lib/liff/use-dashboard-data";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";
import { bangkokDateKey } from "@/lib/utils";

const mealOrder = ["breakfast", "lunch", "dinner", "snack", "other"] as const;

const mealLabel: Record<string, string> = {
  breakfast: "เช้า",
  lunch: "กลางวัน",
  dinner: "เย็น",
  snack: "ดึก / ของว่าง",
  other: "อื่นๆ",
};

function mealKey(type: string | null): string {
  if (type && mealLabel[type]) return type;
  return "other";
}

export default function LiffFoodPage() {
  const { ready, error } = useLiff();
  const { items, error: loadError, loading } = useFoodLogs(14);

  const byDay = useMemo(() => {
    const map = new Map<string, FoodItem[]>();
    for (const item of items) {
      const day = bangkokDateKey(item.loggedAt);
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(item);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [items]);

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
      <PageHeader title="อาหาร" subtitle="ย้อนหลัง 14 วัน · แตะการ์ดเพื่อดูหรือแก้" />

      {loadError && <Alert variant="error">{loadError}</Alert>}
      {loading && items.length === 0 ? <DataLoading label="กำลังโหลดรายการอาหาร…" /> : null}

      {items.length === 0 && !loading ? (
        <EmptyState
          title="ยังไม่มีบันทึกอาหาร"
          description="ส่งรูปอาหารในแชทส่วนตัวกับบอทได้เลย"
        />
      ) : (
        <div className="flex flex-col gap-8">
          {byDay.map(([day, dayItems]) => {
            const meals = new Map<string, FoodItem[]>();
            for (const item of dayItems) {
              const mk = mealKey(item.mealType);
              if (!meals.has(mk)) meals.set(mk, []);
              meals.get(mk)!.push(item);
            }
            const orderedMeals = [
              ...mealOrder.filter((k) => meals.has(k)),
              ...[...meals.keys()].filter((k) => !(mealOrder as readonly string[]).includes(k)),
            ];

            return (
              <section key={day} className="flex flex-col gap-3">
                <h2 className="text-sm font-semibold tracking-wide text-emerald-900">
                  {isoToThaiDisplay(day)}
                </h2>
                {orderedMeals.map((mk) => (
                  <div key={mk} className="flex flex-col gap-2">
                    <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                      {mealLabel[mk] || mk}
                    </p>
                    <ul className="flex flex-col gap-2">
                      {(meals.get(mk) || []).map((f) => (
                        <li key={f.id}>
                          <Link
                            href={`/liff/food/${f.id}/edit`}
                            className="pressable block rounded-2xl border border-emerald-100/80 bg-white/90 px-4 py-3 shadow-[var(--shadow-soft)]"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium text-stone-900">
                                  {f.foodName || "กำลังวิเคราะห์…"}
                                </p>
                                <p className="mt-1 text-sm text-stone-600">
                                  ~{f.calories ?? "?"} แคลอรี
                                </p>
                              </div>
                              <Badge variant={f.isConfirmed ? "confirmed" : "estimate"}>
                                {f.isConfirmed ? "ยืนยันแล้ว" : "ประมาณการ"}
                              </Badge>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
