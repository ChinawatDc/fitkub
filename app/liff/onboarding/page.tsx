"use client";

import { useMemo, useEffect, useState } from "react";
import { PageHeader } from "@/components/liff/page-header";
import { DataLoading, LiffInitLoading } from "@/components/liff/page-loading";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/field";
import { Progress } from "@/components/ui/progress";
import { ThaiDatePicker } from "@/components/ui/thai-date-picker";
import { fetchAuthed } from "@/lib/liff/fetch-authed";
import { useLiff } from "@/lib/line/liff";
import {
  ActivityLevel,
  Gender,
  ageFromBirthDate,
  budgetFromPreset,
  calcBmr,
  calcTdee,
  caloriePresetLabel,
  defaultCalorieGoalPreset,
  mapActivityToExerciseFrequency,
  type CalorieGoalPresetId,
  type EatingStyle,
  type ExerciseFrequency,
  type ExerciseType,
  type IfProtocol,
} from "@/lib/nutrition/tdee";
import { hhmmFromTime } from "@/lib/time-hhmm";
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
  gender: "female" as Gender,
  heightCm: "160",
  currentWeightKg: "60",
  startingWeightKg: "60",
  targetWeightKg: "55",
  activityLevel: "light" as ActivityLevel,
};

function hhmmFromDb(value: string | null | undefined): string {
  return hhmmFromTime(value) || "12:00";
}

export default function OnboardingPage() {
  const { ready, error, authHeaders, profile, reLogin } = useLiff();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [savedLifestyle, setSavedLifestyle] = useState<{
    calorieGoalPreset: CalorieGoalPresetId;
    eatingStyle: EatingStyle;
    ifProtocol: IfProtocol;
    ifWindowStart: string;
    exerciseFrequency: ExerciseFrequency;
    exerciseTypes: ExerciseType[];
  } | null>(null);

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
          const current = Number(p.currentWeightKg ?? emptyForm.currentWeightKg);
          const target = Number(p.targetWeightKg ?? emptyForm.targetWeightKg);
          const activity = (p.activityLevel || emptyForm.activityLevel) as ActivityLevel;
          setForm({
            birthDate: p.birthDate || emptyForm.birthDate,
            gender: (p.gender || emptyForm.gender) as Gender,
            heightCm: p.heightCm != null ? String(p.heightCm) : emptyForm.heightCm,
            currentWeightKg:
              p.currentWeightKg != null ? String(p.currentWeightKg) : emptyForm.currentWeightKg,
            startingWeightKg:
              p.startingWeightKg != null
                ? String(p.startingWeightKg)
                : p.currentWeightKg != null
                  ? String(p.currentWeightKg)
                  : emptyForm.startingWeightKg,
            targetWeightKg:
              p.targetWeightKg != null ? String(p.targetWeightKg) : emptyForm.targetWeightKg,
            activityLevel: activity,
          });
          setSavedLifestyle({
            calorieGoalPreset:
              (p.calorieGoalPreset as CalorieGoalPresetId) ||
              defaultCalorieGoalPreset(current, target),
            eatingStyle: (p.eatingStyle as EatingStyle) || "normal_controlled",
            ifProtocol: (p.ifProtocol as IfProtocol) || "16:8",
            ifWindowStart: hhmmFromDb(p.ifWindowStart),
            exerciseFrequency:
              (p.exerciseFrequency as ExerciseFrequency) ||
              mapActivityToExerciseFrequency(activity),
            exerciseTypes:
              Array.isArray(p.exerciseTypes) && p.exerciseTypes.length
                ? (p.exerciseTypes as ExerciseType[])
                : ["cardio"],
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

  const preview = useMemo(() => {
    const weight = Number(form.currentWeightKg);
    const height = Number(form.heightCm);
    const target = Number(form.targetWeightKg);
    if (!weight || !height || !form.birthDate) return null;
    const age = ageFromBirthDate(form.birthDate);
    const bmr = calcBmr({
      weightKg: weight,
      heightCm: height,
      ageYears: age,
      gender: form.gender,
    });
    const tdee = calcTdee(bmr, form.activityLevel);
    const preset =
      savedLifestyle?.calorieGoalPreset ||
      defaultCalorieGoalPreset(weight, target);
    const { budget } = budgetFromPreset(tdee, preset, form.gender);
    return { tdee, budget, target, preset };
  }, [form, savedLifestyle]);

  function canNextFromStep(s: number): string | null {
    if (s === 0) {
      if (!form.birthDate || !form.heightCm || !form.currentWeightKg) {
        return "กรอกส่วนสูงและน้ำหนักให้ครบ";
      }
      if (!form.targetWeightKg) return "กรอกน้ำหนักเป้าหมาย";
      if (!form.activityLevel) return "เลือกระดับกิจกรรม";
    }
    return null;
  }

  async function submit() {
    setBusy(true);
    setMsg(null);
    try {
      const current = Number(form.currentWeightKg);
      const target = Number(form.targetWeightKg);
      const calorieGoalPreset =
        savedLifestyle?.calorieGoalPreset || defaultCalorieGoalPreset(current, target);
      const eatingStyle = savedLifestyle?.eatingStyle || "normal_controlled";
      const exerciseFrequency =
        savedLifestyle?.exerciseFrequency ||
        mapActivityToExerciseFrequency(form.activityLevel);
      const exerciseTypes = savedLifestyle?.exerciseTypes?.length
        ? savedLifestyle.exerciseTypes
        : (["cardio"] as ExerciseType[]);

      const res = await fetchAuthed(
        "/api/profile",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            birthDate: form.birthDate,
            gender: form.gender,
            heightCm: Number(form.heightCm),
            currentWeightKg: current,
            startingWeightKg: Number(form.startingWeightKg || form.currentWeightKg),
            targetWeightKg: target,
            activityLevel: form.activityLevel,
            calorieGoalPreset,
            eatingStyle,
            ifProtocol: eatingStyle === "if" ? savedLifestyle?.ifProtocol || "16:8" : null,
            ifWindowStart:
              eatingStyle === "if" ? savedLifestyle?.ifWindowStart || "12:00" : null,
            exerciseFrequency,
            exerciseTypes,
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
        {!ready ? <LiffInitLoading /> : <DataLoading label="กำลังโหลดโปรไฟล์…" />}
      </main>
    );
  }

  const totalSteps = 2;
  const stepPct = ((step + 1) / totalSteps) * 100;
  const stepTitles = ["ร่างกาย", "ยืนยัน"];

  return (
    <main className="flex flex-col gap-6 py-6">
      <PageHeader
        title={editing ? "แก้ไขโปรไฟล์" : "ตั้งค่าโปรไฟล์"}
        subtitle={`สวัสดี ${profile?.displayName ?? ""} · ขั้นตอน ${step + 1}/${totalSteps} ${stepTitles[step]}`}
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
              onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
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
              onChange={(e) => {
                const v = e.target.value;
                setForm((f) => ({
                  ...f,
                  currentWeightKg: v,
                  startingWeightKg: editing && f.startingWeightKg ? f.startingWeightKg : v,
                }));
              }}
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
            <Label>ระดับกิจกรรม (คำนวณ TDEE)</Label>
            <Select
              value={form.activityLevel}
              onChange={(e) =>
                setForm({ ...form, activityLevel: e.target.value as ActivityLevel })
              }
            >
              <option value="sedentary">นั่งทำงานเป็นหลัก</option>
              <option value="light">ออกกำลังเบา ๆ</option>
              <option value="moderate">ปานกลาง</option>
              <option value="active">หนัก</option>
              <option value="very_active">หนักมาก</option>
            </Select>
          </div>
          {preview ? (
            <Card className="border-0 bg-[var(--foam)]">
              <CardTitle>TDEE ≈ {preview.tdee} kcal</CardTitle>
              <CardDescription>
                แคลอรี/วันโดยประมาณ ≈ {preview.budget} kcal (
                {caloriePresetLabel(preview.preset)})
              </CardDescription>
            </Card>
          ) : null}
          <p className="text-xs text-stone-500">
            แบบกิน / IF / ประเภทออกกำลัง ปรับได้ทีหลังที่หน้าโปรไฟล์
          </p>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-4">
          <Card className="border-0 bg-[var(--foam)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500">ร่างกาย</p>
            <p className="mt-2 text-lg font-semibold text-emerald-950">
              {genderLabel[form.gender] || form.gender} · {form.heightCm} cm ·{" "}
              {form.currentWeightKg} kg
            </p>
            <p className="mt-1 text-sm text-stone-600">วันเกิด {isoToThaiDisplay(form.birthDate)}</p>
          </Card>
          <Card className="border-0 bg-[var(--foam)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500">เป้าหมาย</p>
            <p className="mt-2 text-3xl font-semibold text-emerald-950">{form.targetWeightKg} kg</p>
            <p className="mt-1 text-sm text-stone-600">
              จาก {form.currentWeightKg} kg ·{" "}
              {activityLabel[form.activityLevel] || form.activityLevel}
            </p>
          </Card>
          <Card className="border-0 bg-[var(--foam)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500">แคลอรี/วัน</p>
            {preview ? (
              <p className="mt-2 text-3xl font-semibold text-emerald-950">{preview.budget}</p>
            ) : (
              <p className="mt-2 text-lg text-stone-500">—</p>
            )}
            <p className="mt-1 text-sm text-stone-600">
              {preview ? `TDEE ≈ ${preview.tdee} · ${caloriePresetLabel(preview.preset)}` : ""}
            </p>
          </Card>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {step < 1 ? (
          <Button
            type="button"
            onClick={() => {
              const err = canNextFromStep(step);
              if (err) {
                setMsg(err);
                return;
              }
              setMsg(null);
              setStep((s) => s + 1);
            }}
          >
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
