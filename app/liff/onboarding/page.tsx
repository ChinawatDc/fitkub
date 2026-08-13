"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/liff/page-header";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { ThaiDatePicker } from "@/components/ui/thai-date-picker";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import { isoToThaiDisplay } from "@/lib/thai-date";

const activityLabel: Record<string, string> = {
  sedentary: "นั่งทำงานเป็นหลัก",
  light: "ออกกำลังเบา ๆ",
  moderate: "ปานกลาง",
  active: "หนัก",
  very_active: "หนักมาก",
};

const genderLabel: Record<string, string> = {
  female: "หญิง",
  male: "ชาย",
  other: "อื่นๆ",
};

const emptyForm = {
  birthDate: "1995-01-01",
  gender: "female",
  heightCm: "160",
  currentWeightKg: "60",
  startingWeightKg: "60",
  targetWeightKg: "55",
  targetDate: "",
  activityLevel: "light",
};

export default function OnboardingPage() {
  const { ready, error, authHeaders, profile, reLogin } = useLiff();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    async function load() {
      setProfileLoading(true);
      try {
        const res = await fetchAuthed(
          "/api/profile",
          { headers: authHeaders() },
          authHeaders,
          reLogin,
        );
        if (!res) return;
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "load failed");
        const p = data.profile;
        if (!cancelled && p) {
          setEditing(true);
          setForm({
            birthDate: p.birthDate || emptyForm.birthDate,
            gender: p.gender || emptyForm.gender,
            heightCm: p.heightCm != null ? String(p.heightCm) : emptyForm.heightCm,
            currentWeightKg:
              p.currentWeightKg != null ? String(p.currentWeightKg) : emptyForm.currentWeightKg,
            startingWeightKg:
              p.startingWeightKg != null ? String(p.startingWeightKg) : emptyForm.startingWeightKg,
            targetWeightKg:
              p.targetWeightKg != null ? String(p.targetWeightKg) : emptyForm.targetWeightKg,
            targetDate: p.targetDate || "",
            activityLevel: p.activityLevel || emptyForm.activityLevel,
          });
        }
      } catch (e) {
        if (!cancelled) setMsg(e instanceof Error ? e.message : "load failed");
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [ready, authHeaders, reLogin]);

  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetchAuthed(
        "/api/profile",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            birthDate: form.birthDate,
            gender: form.gender,
            heightCm: Number(form.heightCm),
            currentWeightKg: Number(form.currentWeightKg),
            startingWeightKg: Number(form.startingWeightKg),
            targetWeightKg: Number(form.targetWeightKg),
            targetDate: form.targetDate || null,
            activityLevel: form.activityLevel,
            complete: true,
          }),
        },
        authHeaders,
        reLogin,
      );
      if (!res) return;
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "save failed");
      setMsg("บันทึกโปรไฟล์แล้ว");
      window.location.href = "/liff/dashboard";
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <Alert variant="error">{error}</Alert>
      </main>
    );
  }
  if (!ready || profileLoading) {
    return (
      <main className="flex flex-col gap-6 py-6">
        <p className="text-stone-500">
          {!ready ? "กำลังเข้าสู่ระบบ LINE…" : "กำลังโหลดโปรไฟล์…"}
        </p>
      </main>
    );
  }

  const stepPct = ((step + 1) / 3) * 100;
  const stepTitles = ["ร่างกาย", "เป้าหมาย", "ยืนยัน"];

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader
        title={editing ? "แก้ไขโปรไฟล์" : "ตั้งค่าโปรไฟล์"}
        subtitle={`สวัสดี ${profile?.displayName ?? ""} · ขั้นตอน ${step + 1}/3 ${stepTitles[step]}`}
      />
      <Progress value={stepPct} />

      {step === 0 && (
        <div className="flex flex-col gap-4">
          <div>
            <Label>วันเกิด</Label>
            <ThaiDatePicker
              value={form.birthDate}
              onChange={(iso) => setForm({ ...form, birthDate: iso || emptyForm.birthDate })}
              placeholder="เลือกวันเกิด (วว/ดด/พ.ศ.)"
            />
          </div>
          <div>
            <Label>เพศ</Label>
            <Select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="female">หญิง</option>
              <option value="male">ชาย</option>
              <option value="other">อื่นๆ</option>
            </Select>
          </div>
          <div>
            <Label>ส่วนสูง (cm)</Label>
            <Input
              inputMode="decimal"
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
            />
          </div>
          <div>
            <Label>น้ำหนักปัจจุบัน (kg)</Label>
            <Input
              inputMode="decimal"
              value={form.currentWeightKg}
              onChange={(e) => setForm({ ...form, currentWeightKg: e.target.value })}
            />
          </div>
          <div>
            <Label>น้ำหนักเริ่มต้น (kg)</Label>
            <Input
              inputMode="decimal"
              value={form.startingWeightKg}
              onChange={(e) => setForm({ ...form, startingWeightKg: e.target.value })}
            />
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-4">
          <div>
            <Label>น้ำหนักเป้าหมาย (kg)</Label>
            <Input
              inputMode="decimal"
              value={form.targetWeightKg}
              onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value })}
            />
          </div>
          <div>
            <Label>วันเป้าหมาย (ถ้ามี)</Label>
            <ThaiDatePicker
              value={form.targetDate}
              onChange={(iso) => setForm({ ...form, targetDate: iso })}
              placeholder="เลือกวันเป้าหมาย (วว/ดด/พ.ศ.)"
            />
          </div>
          <div>
            <Label>ระดับกิจกรรม</Label>
            <Select
              value={form.activityLevel}
              onChange={(e) => setForm({ ...form, activityLevel: e.target.value })}
            >
              <option value="sedentary">นั่งทำงานเป็นหลัก</option>
              <option value="light">ออกกำลังเบา ๆ</option>
              <option value="moderate">ปานกลาง</option>
              <option value="active">หนัก</option>
              <option value="very_active">หนักมาก</option>
            </Select>
          </div>
        </div>
      )}

      {step === 2 && (
        <Card className="flex flex-col gap-3">
          <CardTitle>สรุปก่อนบันทึก</CardTitle>
          <CardDescription>ตรวจดูแล้วกดบันทึกเพื่อคำนวณงบแคลประจำวัน</CardDescription>
          <ul className="flex flex-col gap-2 text-sm text-stone-800">
            <li>
              {genderLabel[form.gender] || form.gender} · สูง {form.heightCm} cm
            </li>
            <li>
              น้ำหนัก {form.currentWeightKg} → เป้า {form.targetWeightKg} kg
            </li>
            <li>วันเกิด: {isoToThaiDisplay(form.birthDate)}</li>
            <li>กิจกรรม: {activityLabel[form.activityLevel] || form.activityLevel}</li>
            {form.targetDate ? <li>วันเป้าหมาย: {isoToThaiDisplay(form.targetDate)}</li> : null}
          </ul>
        </Card>
      )}

      <div className="flex flex-col gap-3">
        {step < 2 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)}>
            ถัดไป
          </Button>
        ) : (
          <Button type="button" disabled={busy} onClick={() => void submit()}>
            {busy ? "กำลังบันทึก…" : editing ? "บันทึกการแก้ไข" : "บันทึกและเริ่มใช้"}
          </Button>
        )}
        {step > 0 ? (
          <Button type="button" variant="secondary" onClick={() => setStep((s) => s - 1)}>
            ย้อนกลับ
          </Button>
        ) : null}
        {msg ? <p className="text-sm text-stone-700">{msg}</p> : null}
      </div>
    </main>
  );
}
