"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/liff/page-header";
import { LiffInitLoading } from "@/components/liff/page-loading";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

export default function VerifyPage() {
  const params = useSearchParams();
  const groupId = params.get("group_id");
  const { ready, error, profile, authHeaders, reLogin } = useLiff();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (!groupId) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetchAuthed(
        "/api/groups/verify",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({ groupId }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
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
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="ยืนยันกลุ่ม FitKub" subtitle="เปิดใช้งานบอทในกลุ่มนี้" />

      <Alert variant="warning">
        กลุ่มที่ยังไม่ยืนยันภายใน 15 นาที บอทจะออกจากกลุ่มอัตโนมัติ
      </Alert>

      {!groupId && <Alert variant="error">ไม่พบ group_id ในลิงก์</Alert>}
      {error && <Alert variant="error">{error}</Alert>}
      {!ready && !error && <LiffInitLoading />}

      {ready && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-stone-700">เข้าสู่ระบบเป็น: {profile?.displayName}</p>
          <Button disabled={!groupId || busy} onClick={() => void confirm()}>
            {busy ? "กำลังยืนยัน…" : "ยืนยันกลุ่มนี้"}
          </Button>
        </div>
      )}
      {status && <p className="text-sm text-stone-800">{status}</p>}
    </main>
  );
}
