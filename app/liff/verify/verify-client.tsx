"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLiff } from "@/lib/line/liff";

export default function VerifyPage() {
  const params = useSearchParams();
  const groupId = params.get("group_id");
  const { ready, error, profile, authHeaders } = useLiff();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (!groupId) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/groups/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ groupId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "verify failed");
      setStatus("ยืนยันกลุ่มสำเร็จ! ไปตั้งค่าโปรไฟล์ต่อได้เลย");
      window.location.href = "/liff/onboarding";
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-semibold text-emerald-900">ยืนยันกลุ่ม FitKub</h1>
      <p className="text-stone-600">
        กลุ่มที่ยังไม่ยืนยันภายใน 15 นาที บอทจะออกจากกลุ่มอัตโนมัติ
      </p>
      {!groupId && <p className="text-red-600">ไม่พบ group_id</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!ready && !error && <p className="text-stone-500">กำลังเข้าสู่ระบบ LINE…</p>}
      {ready && (
        <>
          <p className="text-sm text-stone-700">เข้าสู่ระบบเป็น: {profile?.displayName}</p>
          <Button disabled={!groupId || busy} onClick={() => void confirm()}>
            {busy ? "กำลังยืนยัน…" : "ยืนยันกลุ่มนี้"}
          </Button>
        </>
      )}
      {status && <p className="text-sm text-stone-800">{status}</p>}
    </main>
  );
}
