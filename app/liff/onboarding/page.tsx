"use client";

import { useMemo, useEffect, useState } from "react";
import { Check } from "lucide-react";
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
  CALORIE_GOAL_PRESETS,
  EATING_STYLE_OPTIONS,
  EXERCISE_FREQUENCY_OPTIONS,
  EXERCISE_TYPE_OPTIONS,
  ActivityLevel,
  Gender,
  ageFromBirthDate,
  budgetFromPreset,
  calcBmr,
  calcTdee,
  caloriePresetLabel,
  defaultCalorieGoalPreset,
  eatingStyleLabel,
  exerciseFrequencyLabel,
  exerciseTypesLabel,
  ifEatingHours,
  addHoursToTime,
  mapActivityToExerciseFrequency,
  type CalorieGoalPresetId,
  type EatingStyle,
  type ExerciseFrequency,
  type ExerciseType,
  type IfProtocol,
} from "@/lib/nutrition/tdee";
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
  targetDate: "",
  activityLevel: "light" as ActivityLevel,
  calorieGoalPreset: "mild_loss" as CalorieGoalPresetId,
  eatingStyle: "normal_controlled" as EatingStyle,
  ifProtocol: "16:8" as IfProtocol,
  ifWindowStart: "12:00",
  exerciseFrequency: "1_3_per_week" as ExerciseFrequency,
  exerciseTypes: ["cardio"] as ExerciseType[],
};

function hhmmFromDb(value: string | null | undefined): string {
  if (!value) return "12:00";
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return "12:00";
  return `${String(Number(m[1])).padStart(2, "0")}:${m[2]}`;
}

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
            targetDate: p.targetDate || "",
            activityLevel: activity,
            calorieGoalPreset:
              (p.calorieGoalPreset as CalorieGoalPresetId) ||
              defaultCalorieGoalPreset(current, target),
            eatingStyle: (p.eatingStyle as EatingStyle) || emptyForm.eatingStyle,
            ifProtocol: (p.ifProtocol as IfProtocol) || emptyForm.ifProtocol,
            ifWindowStart: hhmmFromDb(p.ifWindowStart),
            exerciseFrequency:
              (p.exerciseFrequency as ExerciseFrequency) ||
              mapActivityToExerciseFrequency(activity),
            exerciseTypes:
              Array.isArray(p.exerciseTypes) && p.exerciseTypes.length
                ? (p.exerciseTypes as ExerciseType[])
                : emptyForm.exerciseTypes,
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
    const { budget } = budgetFromPreset(tdee, form.calorieGoalPreset, form.gender);
    const ifEnd =
      form.eatingStyle === "if"
        ? addHoursToTime(form.ifWindowStart, ifEatingHours(form.ifProtocol))
        : null;
    return { tdee, budget, ifEnd, target };
  }, [form]);

  function syncPresetFromTargets(nextCurrent: string, nextTarget: string) {
    const c = Number(nextCurrent);
    const t = Number(nextTarget);
    setForm((f) => ({
      ...f,
      currentWeightKg: nextCurrent,
      targetWeightKg: nextTarget,
      calorieGoalPreset:
        c > 0 && t > 0 ? defaultCalorieGoalPreset(c, t) : f.calorieGoalPreset,
    }));
  }

  function toggleExerciseType(id: ExerciseType) {
    setForm((f) => {
      const has = f.exerciseTypes.includes(id);
      if (has && f.exerciseTypes.length === 1) return f;
      return {
        ...f,
        exerciseTypes: has ? f.exerciseTypes.filter((t) => t !== id) : [...f.exerciseTypes, id],
      };
    });
  }

  function canNextFromStep(s: number): string | null {
    if (s === 0) {
      if (!form.birthDate || !form.heightCm || !form.currentWeightKg) return "กรอกข้อมูลร่างกายให้ครบ";
    }
    if (s === 1) {
      if (!form.targetWeightKg || !form.calorieGoalPreset) return "เลือกเป้าน้ำหนักและพรีเซ็ตแคลอรี";
    }
    if (s === 2) {
      if (!form.eatingStyle) return "เลือกแบบการกิน";
      if (!form.exerciseFrequency) return "เลือกความถี่ออกกำลัง";
      if (!form.exerciseTypes.length) return "เลือกอย่างน้อย 1 ประเภทออกกำลัง";
    }
    return null;
  }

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
            startingWeightKg: Number(form.startingWeightKg || form.currentWeightKg),
            targetWeightKg: Number(form.targetWeightKg),
            targetDate: form.targetDate || null,
            activityLevel: form.activityLevel,
            calorieGoalPreset: form.calorieGoalPreset,
            eatingStyle: form.eatingStyle,
            ifProtocol: form.eatingStyle === "if" ? form.ifProtocol : null,
            ifWindowStart: form.eatingStyle === "if" ? form.ifWindowStart : null,
            exerciseFrequency: form.exerciseFrequency,
            exerciseTypes: form.exerciseTypes,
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
        {!ready ? (
          <LiffInitLoading />
        ) : (
          <DataLoading label="กำลังโหลดโปรไฟล์…" />
        )}
      </main>
    );
  }

  const totalSteps = 4;
  const stepPct = ((step + 1) / totalSteps) * 100;
  const stepTitles = ["ร่างกาย", "แคลอรี/วัน", "กิน/ออกกำลัง", "ยืนยัน"];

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
                const c = Number(v);
                const t = Number(form.targetWeightKg);
                setForm((f) => ({
                  ...f,
                  currentWeightKg: v,
                  startingWeightKg: editing && f.startingWeightKg ? f.startingWeightKg : v,
                  calorieGoalPreset:
                    c > 0 && t > 0 ? defaultCalorieGoalPreset(c, t) : f.calorieGoalPreset,
                }));
              }}
            />
            <p className="mt-1 text-xs text-stone-500">
              น้ำหนักเริ่มต้นจะอ้างอิงจากค่านี้ในครั้งแรกโดยอัตโนมัติ
            </p>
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
              onChange={(e) => {
                const v = e.target.value;
                syncPresetFromTargets(form.currentWeightKg, v);
              }}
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
            <Label>ระดับกิจกรรม (คำนวณ TDEE)</Label>
            <Select
              value={form.activityLevel}
              onChange={(e) => {
                const activityLevel = e.target.value as ActivityLevel;
                setForm({
                  ...form,
                  activityLevel,
                  exerciseFrequency: mapActivityToExerciseFrequency(activityLevel),
                });
              }}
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
                แคลอรี/วันจากพรีเซ็ต ≈ {preview.budget} kcal
              </CardDescription>
            </Card>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label>เป้าแคลอรี</Label>
            <div className="grid grid-cols-1 gap-2">
              {CALORIE_GOAL_PRESETS.map((p) => {
                const selected = form.calorieGoalPreset === p.id;
                const sample =
                  preview != null
                    ? budgetFromPreset(preview.tdee, p.id, form.gender).budget
                    : null;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setForm({ ...form, calorieGoalPreset: p.id })}
                    className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${
                      selected
                        ? "border-emerald-500 bg-emerald-50 text-emerald-950"
                        : "border-emerald-100/80 bg-white/80 text-stone-800"
                    }`}
                  >
                    <span className="font-medium">{p.labelTh}</span>
                    <span className="mt-0.5 block text-xs text-stone-500">
                      {p.kgPerWeek === 0
                        ? "รักษาน้ำหนัก"
                        : `${p.kgPerWeek > 0 ? "+" : ""}${p.kgPerWeek} กก./สัปดาห์`}
                      {" · "}
                      {Math.round(p.pctOfTdee * 100)}% TDEE
                      {sample != null ? ` · ~${sample} kcal` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>แบบการกิน</Label>
            {EATING_STYLE_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setForm({ ...form, eatingStyle: o.id })}
                className={`rounded-2xl border px-4 py-3 text-left text-sm ${
                  form.eatingStyle === o.id
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-emerald-100/80 bg-white/80"
                }`}
              >
                {o.labelTh}
              </button>
            ))}
          </div>

          {form.eatingStyle === "if" ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-emerald-100/80 bg-white/80 p-4">
              <div>
                <Label>รูปแบบ IF</Label>
                <Select
                  value={form.ifProtocol}
                  onChange={(e) =>
                    setForm({ ...form, ifProtocol: e.target.value as IfProtocol })
                  }
                >
                  <option value="16:8">16:8 (กิน 8 ชม.)</option>
                  <option value="18:6">18:6 (กิน 6 ชม.)</option>
                </Select>
              </div>
              <div>
                <Label>เริ่มหน้าต่างกิน (Asia/Bangkok)</Label>
                <Input
                  type="time"
                  value={form.ifWindowStart}
                  onChange={(e) => setForm({ ...form, ifWindowStart: e.target.value })}
                />
              </div>
              {preview?.ifEnd ? (
                <p className="text-sm text-stone-600">
                  กินประมาณ {form.ifWindowStart}–{preview.ifEnd}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Label>ความถี่ออกกำลัง</Label>
            {EXERCISE_FREQUENCY_OPTIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setForm({ ...form, exerciseFrequency: o.id })}
                className={`rounded-2xl border px-4 py-3 text-left text-sm ${
                  form.exerciseFrequency === o.id
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-emerald-100/80 bg-white/80"
                }`}
              >
                {o.labelTh}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <Label>ประเภทออกกำลัง (เลือกได้หลายอัน)</Label>
            {EXERCISE_TYPE_OPTIONS.map((o) => {
              const on = form.exerciseTypes.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggleExerciseType(o.id)}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-3 text-left text-sm ${
                    on
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-emerald-100/80 bg-white/80"
                  }`}
                >
                  {on ? <Check className="size-4 shrink-0 text-emerald-800" aria-hidden /> : null}
                  {o.labelTh}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          <Card className="border-0 bg-[var(--foam)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500">ร่างกาย</p>
            <p className="mt-2 text-lg font-semibold text-emerald-950">
              {genderLabel[form.gender] || form.gender} · {form.heightCm} cm · {form.currentWeightKg}{" "}
              kg
            </p>
            <p className="mt-1 text-sm text-stone-600">วันเกิด {isoToThaiDisplay(form.birthDate)}</p>
          </Card>
          <Card className="border-0 bg-[var(--foam)] p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500">เป้าหมาย</p>
            <p className="mt-2 text-3xl font-semibold text-emerald-950">{form.targetWeightKg} kg</p>
            <p className="mt-1 text-sm text-stone-600">
              จาก {form.currentWeightKg} kg
              {form.targetDate ? ` · ถึง ${isoToThaiDisplay(form.targetDate)}` : ""}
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
              {caloriePresetLabel(form.calorieGoalPreset)}
              {preview ? ` · TDEE ≈ ${preview.tdee}` : ""}
            </p>
          </Card>
          <Card className="flex flex-col gap-2 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500">แบบกิน / ออกกำลัง</p>
            <p className="text-sm text-stone-800">
              {eatingStyleLabel(form.eatingStyle)}
              {form.eatingStyle === "if" && preview?.ifEnd
                ? ` · IF ${form.ifProtocol} ${form.ifWindowStart}–${preview.ifEnd}`
                : ""}
            </p>
            <p className="text-sm text-stone-800">
              {exerciseFrequencyLabel(form.exerciseFrequency)} ·{" "}
              {exerciseTypesLabel(form.exerciseTypes)}
            </p>
            <p className="text-sm text-stone-600">
              กิจกรรม: {activityLabel[form.activityLevel] || form.activityLevel}
            </p>
          </Card>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {step < 3 ? (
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
