"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

const JOBS = [
  { id: "daily-plan" as const, label: "ส่งแผนเช้า" },
  { id: "verify-expiry" as const, label: "หมดเวลายืนยันกลุ่ม" },
  { id: "habit-evening" as const, label: "เตือนนิสัยเย็น" },
  { id: "weekly-summary" as const, label: "สรุปสัปดาห์" },
];

export default function AdminToolsPage() {
  const { authHeaders, reLogin } = useLiff();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(job: (typeof JOBS)[number]["id"]) {
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      const res = await fetchAuthed(
        "/api/admin/cron",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ job }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "รันไม่สำเร็จ");
      setMsg("ทำงานเสร็จแล้ว");
    } catch (e) {
      setError(e instanceof Error ? e.message : "รันไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold text-emerald-950">เครื่องมือ</h1>
      {error ? <Alert variant="error">{error}</Alert> : null}
      {msg ? <Alert variant="info">{msg}</Alert> : null}
      <Card className="flex flex-col gap-3 border-stone-200 bg-white">
        <CardTitle>งานตามเวลา</CardTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {JOBS.map((job) => (
            <Button
              key={job.id}
              type="button"
              variant={job.id === "daily-plan" ? "primary" : "secondary"}
              disabled={busy}
              onClick={() => void run(job.id)}
            >
              {busy ? "กำลังทำงาน…" : job.label}
            </Button>
          ))}
        </div>
      </Card>
    </main>
  );
}
