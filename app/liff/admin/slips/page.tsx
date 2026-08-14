"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { DataLoading } from "@/components/liff/page-loading";
import { planLabel, slipStatusLabel } from "@/lib/admin/labels";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

type SlipItem = {
  id: string;
  groupName: string | null;
  lineGroupId: string;
  groupPlan: string;
  displayName: string | null;
  lineUserId: string;
  requestedPlan: string;
  status: string;
  createdAt: string;
  imageUrl: string | null;
};

export default function AdminSlipsPage() {
  const { authHeaders, reLogin } = useLiff();
  const [items, setItems] = useState<SlipItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetchAuthed(
      "/api/admin/payment-slips?status=pending",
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
  }, [authHeaders, reLogin]);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(slipId: string, action: "approve" | "reject") {
    let adminNote: string | undefined;
    if (action === "reject") {
      const note = window.prompt("เหตุผลที่ปฏิเสธ");
      if (!note?.trim()) return;
      adminNote = note.trim();
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetchAuthed(
        "/api/admin/payment-slips",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ slipId, action, adminNote }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ตรวจสลิปไม่สำเร็จ");
      setMsg(action === "approve" ? "อนุมัติสลิปแล้ว" : "ปฏิเสธสลิปแล้ว");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "ตรวจสลิปไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold text-emerald-950">สลิป</h1>
      {error ? <Alert variant="error">{error}</Alert> : null}
      {msg ? <Alert variant="info">{msg}</Alert> : null}
      {loading ? <DataLoading label="กำลังโหลดสลิป…" /> : null}
      <Card className="flex flex-col gap-3 border-stone-200 bg-white">
        <CardTitle>สลิปรอตรวจ ({items.length})</CardTitle>
        <CardDescription>อนุมัติแล้วจะตั้งแผนกลุ่มตามที่ขอ (30 วัน)</CardDescription>
        <ul className="flex flex-col gap-4">
          {items.map((s) => (
            <li key={s.id} className="flex flex-col gap-3 rounded-2xl border border-stone-200 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5 text-sm">
                  <span className="font-medium">
                    {s.groupName || s.lineGroupId} → {planLabel(s.requestedPlan)}
                  </span>
                  <span className="text-xs text-stone-500">
                    จาก {s.displayName || s.lineUserId} · แผนปัจจุบัน {planLabel(s.groupPlan)}
                    {s.createdAt ? ` · ${isoToThaiDisplay(s.createdAt)}` : ""}
                  </span>
                </div>
                <Badge variant="estimate">{slipStatusLabel(s.status)}</Badge>
              </div>
              {s.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.imageUrl}
                  alt="สลิปโอน"
                  className="max-h-64 w-full rounded-xl bg-stone-50 object-contain"
                />
              ) : (
                <p className="text-xs text-stone-500">ไม่มีรูป หรือโหลดไม่สำเร็จ</p>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  className="text-sm font-medium text-emerald-800 underline"
                  onClick={() => void review(s.id, "approve")}
                >
                  อนุมัติและเปิดแผน
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="text-sm font-medium text-red-700 underline"
                  onClick={() => void review(s.id, "reject")}
                >
                  ปฏิเสธ
                </button>
              </div>
            </li>
          ))}
          {!loading && items.length === 0 ? (
            <p className="text-sm text-stone-500">ไม่มีสลิปรอตรวจ</p>
          ) : null}
        </ul>
      </Card>
    </main>
  );
}
