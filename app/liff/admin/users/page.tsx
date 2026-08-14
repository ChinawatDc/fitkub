"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { DataLoading } from "@/components/liff/page-loading";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

type UserItem = {
  id: string;
  lineUserId: string;
  displayName: string | null;
  isAdmin?: boolean;
  onboardingCompleted: boolean;
  currentWeightKg: string | null;
  targetWeightKg: string | null;
};

export default function AdminUsersPage() {
  const { authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<UserItem[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (query?: string) => {
      setLoading(true);
      setError(null);
      const qs = (query ?? q).trim();
      const url = qs ? `/api/admin/users?q=${encodeURIComponent(qs)}` : "/api/admin/users";
      const res = await fetchAuthed(url, {}, authHeaders, reLogin);
      if (!res) return;
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "โหลดไม่สำเร็จ");
        setLoading(false);
        return;
      }
      setItems(data.items || []);
      setLoading(false);
    },
    [q, authHeaders, reLogin],
  );

  useEffect(() => {
    void load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authHeaders, reLogin]);

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold text-emerald-950">ผู้ใช้</h1>
      {error ? <Alert variant="error">{error}</Alert> : null}
      <div className="flex gap-2">
        <Input
          placeholder="ค้นหาชื่อหรือ LINE ID"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Button
          type="button"
          className="w-auto shrink-0 px-4"
          onClick={() => void load()}
        >
          ค้นหา
        </Button>
      </div>
      {loading ? <DataLoading label="กำลังโหลดผู้ใช้…" /> : null}
      <Card className="flex flex-col gap-2 border-stone-200 bg-white p-3">
        <CardTitle className="px-1">รายการผู้ใช้</CardTitle>
        <ul className="flex flex-col gap-2">
          {items.map((u) => (
            <li key={u.id}>
              <Link
                href={`/liff/admin/users/${u.id}`}
                className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 px-3 py-3 hover:bg-stone-50"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-medium truncate">{u.displayName || u.lineUserId}</span>
                  <span className="text-xs text-stone-500">
                    {u.currentWeightKg ?? "—"} → {u.targetWeightKg ?? "—"} kg
                  </span>
                </div>
                <div className="flex shrink-0 gap-1">
                  {u.isAdmin ? <Badge variant="confirmed">ผู้ดูแล</Badge> : null}
                  <Badge variant={u.onboardingCompleted ? "confirmed" : "estimate"}>
                    {u.onboardingCompleted ? "ตั้งโปรไฟล์แล้ว" : "ยังไม่ครบ"}
                  </Badge>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
