"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { DataLoading } from "@/components/liff/page-loading";
import { groupStatusLabel, planLabel } from "@/lib/admin/labels";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

type GroupItem = {
  id: string;
  groupName: string | null;
  status: string;
  plan?: string;
  lineGroupId: string;
};

export default function AdminGroupsPage() {
  const { authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<GroupItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await fetchAuthed("/api/admin/groups", {}, authHeaders, reLogin);
      if (!res) return;
      const data = await res.json();
      if (!res.ok) {
        if (!cancelled) setError(data.error || "โหลดไม่สำเร็จ");
        setLoading(false);
        return;
      }
      if (!cancelled) {
        setItems(data.items || []);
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
      <h1 className="text-xl font-semibold text-emerald-950">กลุ่ม</h1>
      {error ? <Alert variant="error">{error}</Alert> : null}
      {loading ? <DataLoading label="กำลังโหลดกลุ่ม…" /> : null}
      <Card className="flex flex-col gap-2 border-stone-200 bg-white p-3">
        <CardTitle className="px-1">รายการกลุ่ม</CardTitle>
        <ul className="flex flex-col gap-2">
          {items.map((g) => (
            <li key={g.id}>
              <Link
                href={`/liff/admin/groups/${g.id}`}
                className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 px-3 py-3 hover:bg-stone-50"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-medium truncate">{g.groupName || g.lineGroupId}</span>
                  <span className="text-xs text-stone-500">แผน {planLabel(g.plan)}</span>
                </div>
                <Badge
                  variant={
                    g.status === "active"
                      ? "confirmed"
                      : g.status === "pending_verification"
                        ? "estimate"
                        : "muted"
                  }
                >
                  {groupStatusLabel(g.status)}
                </Badge>
              </Link>
            </li>
          ))}
          {!loading && items.length === 0 ? (
            <p className="px-1 text-sm text-stone-500">ยังไม่มีกลุ่ม</p>
          ) : null}
        </ul>
      </Card>
    </main>
  );
}
