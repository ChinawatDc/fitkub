"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

type PlanId = "free" | "go" | "plus" | "pro";
type FeatureAccess = boolean | "trial";
type PlanFeatures = {
  members: number;
  pdf: FeatureAccess;
  exerciseUpload: FeatureAccess;
  aiMenu: FeatureAccess;
  labelTh: string;
};

const ORDER: PlanId[] = ["free", "go", "plus", "pro"];

function accessLabel(v: FeatureAccess): string {
  if (v === true) return "มี";
  if (v === "trial") return "ทดลอง 7 วัน";
  return "ไม่มี";
}

export default function BillingPage() {
  const { ready, error, authHeaders, reLogin } = useLiff();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [plan, setPlan] = useState<PlanId>("free");
  const [catalog, setCatalog] = useState<Record<PlanId, PlanFeatures> | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const promptPay = process.env.NEXT_PUBLIC_BILLING_PROMPTPAY || "";
  const bankText = process.env.NEXT_PUBLIC_BILLING_BANK_TEXT || "";
  const contactLine = process.env.NEXT_PUBLIC_BILLING_CONTACT_LINE || "";

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchAuthed(
          "/api/billing/plan",
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        if (!cancelled) {
          setPlan(data.plan || "free");
          setCatalog(data.catalog || null);
          setTrialEndsAt(data.trialEndsAt || null);
        }
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : "load failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders, reLogin]);

  async function copyPay() {
    const text = [promptPay, bankText].filter(Boolean).join("\n");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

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
      <PageHeader title="สมาชิกภาพ" subtitle="เลือกแพ็ก แล้วโอนแจ้งแอดมิน" />
      {loadError ? <Alert variant="error">{loadError}</Alert> : null}
      {loading ? <DataLoading label="กำลังโหลดแผน…" /> : null}

      <Card className="border-0 bg-[var(--foam)] p-4">
        <p className="text-xs uppercase tracking-wider text-stone-500">แผนปัจจุบัน</p>
        <p className="mt-1 text-2xl font-semibold text-emerald-950">{plan.toUpperCase()}</p>
        {trialEndsAt ? (
          <CardDescription className="mt-1">
            ทดลองฟีเจอร์บางอย่างถึง {isoToThaiDisplay(trialEndsAt)}
          </CardDescription>
        ) : null}
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-emerald-950">แพ็กเกจ</h2>
        {ORDER.map((id) => {
          const f = catalog?.[id];
          if (!f) return null;
          const active = plan === id;
          return (
            <div
              key={id}
              className={`rounded-2xl border px-4 py-3 ${
                active
                  ? "border-emerald-600 bg-emerald-50"
                  : "border-emerald-100/80 bg-white/90"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-emerald-950">{f.labelTh}</p>
                {active ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
                    <Check className="size-3.5" aria-hidden />
                    ใช้อยู่
                  </span>
                ) : null}
              </div>
              <ul className="mt-2 space-y-1 text-sm text-stone-600">
                <li>สมาชิกสูงสุด {f.members} คน</li>
                <li>รายงาน PDF: {accessLabel(f.pdf)}</li>
                <li>อัปโหลดออกกำลัง: {accessLabel(f.exerciseUpload)}</li>
                <li>แผนมื้อ AI: {accessLabel(f.aiMenu)}</li>
              </ul>
            </div>
          );
        })}
      </section>

      <Card className="flex flex-col gap-3">
        <CardTitle>ชำระเงิน (โอนมือ)</CardTitle>
        <CardDescription>
          โอนแล้วทักแอดมินเพื่อเปิดแผน — ไม่ตัดบัตรอัตโนมัติ
        </CardDescription>
        {promptPay || bankText ? (
          <div className="whitespace-pre-wrap rounded-2xl bg-[var(--foam)] px-3 py-3 text-sm text-stone-800">
            {promptPay ? `PromptPay: ${promptPay}\n` : ""}
            {bankText || ""}
          </div>
        ) : (
          <Alert variant="info">ยังไม่ได้ตั้งเลขโอนในระบบ — ทักแอดมินโดยตรง</Alert>
        )}
        {promptPay || bankText ? (
          <Button type="button" variant="secondary" onClick={() => void copyPay()}>
            <span className="inline-flex items-center gap-2">
              <Copy className="size-4" aria-hidden />
              {copied ? "คัดลอกแล้ว" : "คัดลอกข้อมูลโอน"}
            </span>
          </Button>
        ) : null}
        {contactLine ? (
          <a
            href={contactLine}
            className="inline-flex w-full items-center justify-center rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-medium text-white"
            target="_blank"
            rel="noreferrer"
          >
            ทักแอดมินทาง LINE
          </a>
        ) : (
          <p className="text-sm text-stone-600">ทักแอดมิน FitKub หลังโอนเพื่ออัปเกรดแผน</p>
        )}
      </Card>

      <Link href="/liff/profile" className="text-sm text-emerald-900 underline">
        กลับโปรไฟล์
      </Link>
    </main>
  );
}
