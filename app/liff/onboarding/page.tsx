"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { useLiff } from "@/lib/line/liff";

export default function OnboardingPage() {
  const { ready, error, authHeaders, profile } = useLiff();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    birthDate: "1995-01-01",
    gender: "female",
    heightCm: "160",
    currentWeightKg: "60",
    startingWeightKg: "60",
    targetWeightKg: "55",
    targetDate: "",
    activityLevel: "light",
  });

  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/profile", {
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
      });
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

  if (error) return <main className="p-6 text-red-600">{error}</main>;
  if (!ready) return <main className="p-6 text-stone-500">กำลังเข้าสู่ระบบ LINE…</main>;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3 px-4 py-8">
      <h1 className="text-2xl font-semibold text-emerald-900">ตั้งค่าโปรไฟล์</h1>
      <p className="text-sm text-stone-600">สวัสดี {profile?.displayName}</p>

      <div>
        <Label>วันเกิด</Label>
        <Input
          type="date"
          value={form.birthDate}
          onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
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
        <Input
          type="date"
          value={form.targetDate}
          onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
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

      <Button disabled={busy} onClick={() => void submit()}>
        {busy ? "กำลังบันทึก…" : "บันทึกและไป Dashboard"}
      </Button>
      {msg && <p className="text-sm">{msg}</p>}
    </main>
  );
}
