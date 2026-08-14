"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Card, CardDescription } from "@/components/ui/card";
import { DataLoading } from "@/components/liff/page-loading";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

type Overview = {
  groupsTotal: number;
  statusCounts: Record<string, number>;
  usersTotal: number;
  onboardedTotal: number;
  foodToday: number;
  planDate: string;
};

export default function AdminOverviewPage() {
  const { authHeaders, reLogin } = useLiff();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const res = await fetchAuthed("/api/admin/overview", {}, authHeaders, reLogin);
      if (!res) return;
      const data = await res.json();
      if (!res.ok) {
        if (!cancelled) setError(data.error || "โหลดไม่สำเร็จ");
        setLoading(false);
        return;
      }
      if (!cancelled) {
        setOverview(data);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [authHeaders, reLogin]);

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold text-emerald-950">ภาพรวม</h1>
      {error ? <Alert variant="error">{error}</Alert> : null}
      {loading ? <DataLoading label="กำลังโหลดภาพรวม…" /> : null}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="flex flex-col gap-1 border-stone-200 bg-white">
          <CardDescription>กลุ่ม</CardDescription>
          <p className="text-2xl font-semibold">{overview?.groupsTotal ?? "—"}</p>
        </Card>
        <Card className="flex flex-col gap-1 border-stone-200 bg-white">
          <CardDescription>ใช้งานอยู่</CardDescription>
          <p className="text-2xl font-semibold">{overview?.statusCounts?.active ?? 0}</p>
        </Card>
        <Card className="flex flex-col gap-1 border-stone-200 bg-white">
          <CardDescription>ผู้ใช้ / ตั้งโปรไฟล์แล้ว</CardDescription>
          <p className="text-2xl font-semibold">
            {overview?.usersTotal ?? "—"} / {overview?.onboardedTotal ?? "—"}
          </p>
        </Card>
        <Card className="flex flex-col gap-1 border-stone-200 bg-white">
          <CardDescription>อาหารวันนี้</CardDescription>
          <p className="text-2xl font-semibold">{overview?.foodToday ?? "—"}</p>
        </Card>
      </section>
      <p className="text-xs text-stone-500">
        แผนวันที่ {overview?.planDate ? isoToThaiDisplay(overview.planDate) : "—"}
      </p>
    </main>
  );
}
