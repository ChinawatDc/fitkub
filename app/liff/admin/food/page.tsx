"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { DataLoading } from "@/components/liff/page-loading";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { toThaiDisplay } from "@/lib/thai-date";

type FoodItem = {
  id: string;
  foodName: string | null;
  calories: string | null;
  isConfirmed: boolean;
  loggedAt: string;
  displayName: string | null;
};

export default function AdminFoodPage() {
  const { authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [q, setQ] = useState("");
  const [trash, setTrash] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (trash) p.set("trash", "1");
    const qs = p.toString();
    const res = await fetchAuthed(
      qs ? `/api/admin/food-logs?${qs}` : "/api/admin/food-logs",
      {},
      authHeaders,
      reLogin,
    );
    if (!res) return;
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "โหลดไม่สำเร็จ");
      setLoading(false);
      return;
    }
    setItems(data.items || []);
    setLoading(false);
  }, [q, trash, authHeaders, reLogin]);

  useEffect(() => {
    void load();
  }, [trash]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authHeaders, reLogin]);

  async function deleteFood(id: string) {
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/food-logs",
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ id, purge: trash }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ลบไม่สำเร็จ");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ลบไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function restoreFood(id: string) {
    setBusy(true);
    try {
      const res = await fetchAuthed(
        "/api/admin/food-logs",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ id, action: "restore" }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "กู้คืนไม่สำเร็จ");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "กู้คืนไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold text-emerald-950">
        {trash ? "ถังขยะอาหาร" : "อาหาร"}
      </h1>
      {error ? <Alert variant="error">{error}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="ค้นหาชื่ออาหารหรือชื่อคน"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <Button type="button" className="w-auto shrink-0 px-4" onClick={() => void load()}>
          ค้นหา
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-auto shrink-0 px-4"
          onClick={() => setTrash((v) => !v)}
        >
          {trash ? "ดูรายการปกติ" : "ดูถังขยะ"}
        </Button>
      </div>
      {loading ? <DataLoading label="กำลังโหลดอาหาร…" /> : null}
      <Card className="flex flex-col gap-2 border-stone-200 bg-white p-3">
        <CardTitle className="px-1">{trash ? "ถังขยะ" : "อาหารล่าสุด"}</CardTitle>
        <ul className="flex flex-col gap-2">
          {items.map((f) => (
            <li
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 px-3 py-2.5"
            >
              <div className="flex flex-col">
                <span className="font-medium">{f.foodName || "…"}</span>
                <span className="text-xs text-stone-500">
                  {f.displayName || "—"} · ประมาณ {f.calories ?? "?"} แคลอรี
                  {f.loggedAt ? ` · ${toThaiDisplay(f.loggedAt)}` : ""}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={f.isConfirmed ? "confirmed" : "estimate"}>
                  {f.isConfirmed ? "ยืนยันแล้ว" : "ค่าประมาณการ"}
                </Badge>
                {trash ? (
                  <button
                    type="button"
                    disabled={busy}
                    className="text-xs text-emerald-800 underline"
                    onClick={() => void restoreFood(f.id)}
                  >
                    กู้คืน
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  className="text-xs text-red-700 underline"
                  onClick={() => void deleteFood(f.id)}
                >
                  {trash ? "ลบถาวร" : "ลบ"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
