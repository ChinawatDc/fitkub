"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, Upload } from "lucide-react";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/field";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

type PlanId = "free" | "go" | "plus" | "pro";
type PaidPlanId = "go" | "plus" | "pro";
type FeatureAccess = boolean | "trial";
type PlanFeatures = {
  members: number;
  pdf: FeatureAccess;
  exerciseUpload: FeatureAccess;
  aiMenu: FeatureAccess;
  labelTh: string;
};

type SlipInfo = {
  id: string;
  requestedPlan: string;
  status: string;
  adminNote: string | null;
  createdAt: string;
  reviewedAt?: string | null;
};

const ORDER: PlanId[] = ["free", "go", "plus", "pro"];
const PAID: PaidPlanId[] = ["go", "plus", "pro"];

function accessLabel(v: FeatureAccess): string {
  if (v === true) return "มี";
  if (v === "trial") return "ทดลอง 7 วัน";
  return "ไม่มี";
}

function statusLabel(status: string): string {
  if (status === "pending") return "รอแอดมินตรวจ";
  if (status === "approved") return "อนุมัติแล้ว";
  if (status === "rejected") return "ถูกปฏิเสธ";
  return status;
}

export default function BillingPage() {
  const { ready, error, authHeaders, reLogin } = useLiff();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [plan, setPlan] = useState<PlanId>("free");
  const [catalog, setCatalog] = useState<Record<PlanId, PlanFeatures> | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [pendingSlip, setPendingSlip] = useState<SlipInfo | null>(null);
  const [latestSlip, setLatestSlip] = useState<SlipInfo | null>(null);
  const [hasGroup, setHasGroup] = useState(true);
  const [targetPlan, setTargetPlan] = useState<PaidPlanId>("go");
  const [file, setFile] = useState<File | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState<string | null>(null);

  const promptPay = process.env.NEXT_PUBLIC_BILLING_PROMPTPAY || "";
  const bankText = process.env.NEXT_PUBLIC_BILLING_BANK_TEXT || "";
  const contactLine = process.env.NEXT_PUBLIC_BILLING_CONTACT_LINE || "";

  async function load() {
    setLoading(true);
    setLoadError(null);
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
      setPlan(data.plan || "free");
      setCatalog(data.catalog || null);
      setTrialEndsAt(data.trialEndsAt || null);
      setPendingSlip(data.pendingSlip || null);
      setLatestSlip(data.latestSlip || null);
      setHasGroup(Boolean(data.group));
      if (data.pendingSlip?.requestedPlan && PAID.includes(data.pendingSlip.requestedPlan)) {
        setTargetPlan(data.pendingSlip.requestedPlan as PaidPlanId);
      }
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "load failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!ready) return;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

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

  async function submitSlip() {
    if (!file) {
      setSaveError("เลือกไฟล์รูปสลิปก่อน");
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaveOk(null);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("requestedPlan", targetPlan);
      const res = await fetchAuthed(
        "/api/billing/slips",
        { method: "POST", headers: authHeaders(), body: form },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "ส่งสลิปไม่สำเร็จ");
      setFile(null);
      setSaveOk("ส่งสลิปแล้ว — รอแอดมินตรวจ");
      await load();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "ส่งสลิปไม่สำเร็จ");
    } finally {
      setSaving(false);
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

  const blockedByPending = Boolean(pendingSlip);
  const showRejectedHint =
    !pendingSlip && latestSlip?.status === "rejected" ? latestSlip : null;

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader title="สมาชิกภาพ" subtitle="โอนแล้วอัปโหลดสลิป — แอดมินเปิดแผนให้" />
      {loadError ? <Alert variant="error">{loadError}</Alert> : null}
      {loading ? <DataLoading label="กำลังโหลดแผน…" /> : null}

      {!hasGroup && !loading ? (
        <Alert variant="error">ยังไม่มีกลุ่ม active — เชิญบอทเข้ากลุ่มแล้วกดยืนยันก่อนอัปเกรด</Alert>
      ) : null}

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
          โอนตามบัญชีด้านล่าง แล้วอัปโหลดสลิป — แอดมินจะตรวจและเปิดแผนให้ ไม่ตัดบัตรอัตโนมัติ
        </CardDescription>
        {promptPay || bankText ? (
          <div className="whitespace-pre-wrap rounded-2xl bg-[var(--foam)] px-3 py-3 text-sm text-stone-800">
            {promptPay ? `PromptPay: ${promptPay}\n` : ""}
            {bankText || ""}
          </div>
        ) : (
          <Alert variant="info">ยังไม่ได้ตั้งเลขโอนในระบบ</Alert>
        )}
        {promptPay || bankText ? (
          <Button type="button" variant="secondary" onClick={() => void copyPay()}>
            <span className="inline-flex items-center gap-2">
              <Copy className="size-4" aria-hidden />
              {copied ? "คัดลอกแล้ว" : "คัดลอกข้อมูลโอน"}
            </span>
          </Button>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-3">
        <CardTitle>อัปโหลดสลิป</CardTitle>
        {pendingSlip ? (
          <Alert variant="info">
            สลิปแผน {pendingSlip.requestedPlan.toUpperCase()} {statusLabel(pendingSlip.status)}
            {pendingSlip.createdAt
              ? ` · ส่งเมื่อ ${isoToThaiDisplay(pendingSlip.createdAt)}`
              : ""}
          </Alert>
        ) : null}
        {showRejectedHint ? (
          <Alert variant="error">
            สลิปก่อนหน้าถูกปฏิเสธ
            {showRejectedHint.adminNote ? `: ${showRejectedHint.adminNote}` : ""}
            {" — ส่งใหม่ได้"}
          </Alert>
        ) : null}

        <div>
          <Label>แผนที่ต้องการ</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {PAID.map((id) => (
              <button
                key={id}
                type="button"
                disabled={blockedByPending || saving}
                onClick={() => setTargetPlan(id)}
                className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                  targetPlan === id
                    ? "border-emerald-700 bg-emerald-700 text-white"
                    : "border-emerald-200 bg-white text-emerald-950"
                }`}
              >
                {catalog?.[id]?.labelTh || id}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label>รูปสลิปโอน</Label>
          <input
            type="file"
            accept="image/*"
            disabled={blockedByPending || saving || !hasGroup}
            className="mt-2 block w-full text-sm text-stone-700"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        {saveError ? <Alert variant="error">{saveError}</Alert> : null}
        {saveOk ? <Alert variant="info">{saveOk}</Alert> : null}

        <Button
          type="button"
          disabled={blockedByPending || saving || !hasGroup || !file}
          onClick={() => void submitSlip()}
        >
          <span className="inline-flex items-center gap-2">
            <Upload className="size-4" aria-hidden />
            {saving ? "กำลังส่ง…" : "ส่งสลิปให้แอดมินตรวจ"}
          </span>
        </Button>

        {contactLine ? (
          <a
            href={contactLine}
            className="text-center text-sm text-emerald-800 underline"
            target="_blank"
            rel="noreferrer"
          >
            ทักแอดมินทาง LINE (สำรอง)
          </a>
        ) : null}
      </Card>

      <Link href="/liff/profile" className="text-sm text-emerald-900 underline">
        กลับโปรไฟล์
      </Link>
    </main>
  );
}
