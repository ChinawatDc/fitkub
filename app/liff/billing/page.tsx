"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";

function BillingInner() {
  const { ready, error, authHeaders, reLogin } = useLiff();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(
    params.get("success") === "1"
      ? "ชำระเงินสำเร็จ — รอ webhook อัปเดตแผน Pro"
      : params.get("canceled") === "1"
        ? "ยกเลิก Checkout แล้ว"
        : null,
  );

  async function startCheckout() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/billing/checkout",
        {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "checkout failed");
      if (data.url) window.location.href = data.url;
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  async function openPortal() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/billing/portal",
        {
          method: "POST",
          headers: { ...authHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "portal failed");
      if (data.url) window.location.href = data.url;
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <Alert variant="error">{error}</Alert>;
  if (!ready) return <LiffInitLoading />;

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="สมาชิกภาพ" subtitle="FitKub Pro" />
      {msg ? <Alert variant="info">{msg}</Alert> : null}
      <Card className="flex flex-col gap-3">
        <CardTitle>อัปเกรดเป็น Pro</CardTitle>
        <CardDescription>
          กลุ่ม free รับสมาชิกได้จำกัด — Pro เพิ่มลิมิตผ่าน Stripe Checkout
        </CardDescription>
        <Button type="button" disabled={busy} onClick={() => void startCheckout()}>
          ไปหน้าชำระเงิน
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void openPortal()}>
          จัดการบิล (Portal)
        </Button>
      </Card>
      <Link href="/liff/profile" className="text-sm text-emerald-900 underline">
        กลับโปรไฟล์
      </Link>
    </main>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<DataLoading label="…" />}>
      <BillingInner />
    </Suspense>
  );
}
