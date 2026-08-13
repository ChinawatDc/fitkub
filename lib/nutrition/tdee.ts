export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export type Gender = "male" | "female" | "other";

export type CalorieGoalPresetId =
  | "aggressive_loss"
  | "loss"
  | "mild_loss"
  | "maintain"
  | "mild_gain"
  | "gain"
  | "aggressive_gain";

export type EatingStyle = "clean" | "if" | "normal_controlled";
export type IfProtocol = "16:8" | "18:6";
export type ExerciseFrequency = "daily" | "4_5_per_week" | "1_3_per_week";
export type ExerciseType = "cardio" | "running" | "weights";

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

export const CALORIE_GOAL_PRESETS: Array<{
  id: CalorieGoalPresetId;
  labelTh: string;
  kgPerWeek: number;
  pctOfTdee: number;
}> = [
  { id: "aggressive_loss", labelTh: "ลดอย่างมาก", kgPerWeek: -1, pctOfTdee: 0.64 },
  { id: "loss", labelTh: "ลดน้ำหนัก", kgPerWeek: -0.5, pctOfTdee: 0.82 },
  { id: "mild_loss", labelTh: "ลดเล็กน้อย", kgPerWeek: -0.25, pctOfTdee: 0.91 },
  { id: "maintain", labelTh: "รักษาน้ำหนัก", kgPerWeek: 0, pctOfTdee: 1 },
  { id: "mild_gain", labelTh: "เพิ่มเล็กน้อย", kgPerWeek: 0.25, pctOfTdee: 1.09 },
  { id: "gain", labelTh: "เพิ่มน้ำหนัก", kgPerWeek: 0.5, pctOfTdee: 1.18 },
  { id: "aggressive_gain", labelTh: "เพิ่มอย่างมาก", kgPerWeek: 1, pctOfTdee: 1.36 },
];

export const EATING_STYLE_OPTIONS: Array<{ id: EatingStyle; labelTh: string }> = [
  { id: "clean", labelTh: "กินคลีน" },
  { id: "if", labelTh: "กิน IF" },
  { id: "normal_controlled", labelTh: "กินปกติแต่คุมแคลอรี" },
];

export const EXERCISE_FREQUENCY_OPTIONS: Array<{ id: ExerciseFrequency; labelTh: string }> = [
  { id: "daily", labelTh: "ทุกวัน" },
  { id: "4_5_per_week", labelTh: "อาทิตย์ละ 4–5 ครั้ง" },
  { id: "1_3_per_week", labelTh: "อาทิตย์ละ 1–3 ครั้ง" },
];

export const EXERCISE_TYPE_OPTIONS: Array<{ id: ExerciseType; labelTh: string }> = [
  { id: "cardio", labelTh: "คาร์ดิโอ" },
  { id: "running", labelTh: "วิ่ง" },
  { id: "weights", labelTh: "เวท / แรงต้าน" },
];

/** Mifflin-St Jeor BMR */
export function calcBmr(input: {
  weightKg: number;
  heightCm: number;
  ageYears: number;
  gender: Gender;
}): number {
  const { weightKg, heightCm, ageYears, gender } = input;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears;
  if (gender === "male") return base + 5;
  if (gender === "female") return base - 161;
  return base - 78;
}

export function calcTdee(bmr: number, activity: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIER[activity]);
}

export function ageFromBirthDate(birthDate: string, today = new Date()): number {
  const b = new Date(birthDate);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age -= 1;
  return Math.max(age, 15);
}

export function minCalorieFloor(gender: Gender): number {
  if (gender === "male") return 1500;
  if (gender === "female") return 1200;
  return 1300;
}

export function budgetFromPreset(
  tdee: number,
  presetId: CalorieGoalPresetId,
  gender: Gender,
): { budget: number; deficit: number; pctOfTdee: number } {
  const preset = CALORIE_GOAL_PRESETS.find((p) => p.id === presetId) || CALORIE_GOAL_PRESETS[3];
  const floor = minCalorieFloor(gender);
  const budget = Math.max(floor, Math.round(tdee * preset.pctOfTdee));
  return {
    budget,
    deficit: Math.max(0, tdee - budget),
    pctOfTdee: preset.pctOfTdee,
  };
}

export function defaultCalorieGoalPreset(
  currentWeightKg: number,
  targetWeightKg: number,
): CalorieGoalPresetId {
  if (targetWeightKg < currentWeightKg) return "mild_loss";
  if (targetWeightKg > currentWeightKg) return "mild_gain";
  return "maintain";
}

export function mapActivityToExerciseFrequency(activity: ActivityLevel): ExerciseFrequency {
  if (activity === "sedentary" || activity === "light") return "1_3_per_week";
  if (activity === "moderate") return "4_5_per_week";
  return "daily";
}

export function calcCalorieBudget(input: {
  tdee: number;
  currentWeightKg: number;
  targetWeightKg: number;
  targetDate: string | null;
  gender: Gender;
  presetId?: CalorieGoalPresetId | null;
}): { budget: number; deficit: number } {
  const { tdee, currentWeightKg, targetWeightKg, targetDate, gender, presetId } = input;

  if (presetId) {
    const fromPreset = budgetFromPreset(tdee, presetId, gender);
    return { budget: fromPreset.budget, deficit: fromPreset.deficit };
  }

  const minBudget = minCalorieFloor(gender);
  let deficit = 0;
  if (targetWeightKg < currentWeightKg) {
    const kgToLose = currentWeightKg - targetWeightKg;
    let weeks = 12;
    if (targetDate) {
      const days = Math.max(
        1,
        Math.ceil((new Date(targetDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
      );
      weeks = Math.max(1, days / 7);
    }
    deficit = Math.min(750, Math.max(250, Math.round((kgToLose * 7700) / (weeks * 7))));
  }

  const budget = Math.max(minBudget, Math.round(tdee - deficit));
  return { budget, deficit: Math.max(0, tdee - budget) };
}

export function ifEatingHours(protocol: IfProtocol | null | undefined): number {
  if (protocol === "18:6") return 6;
  return 8;
}

/** "12:00" + hours → "20:00" */
export function addHoursToTime(startHhMm: string, hours: number): string {
  const [h, m] = startHhMm.split(":").map(Number);
  const total = ((h || 0) * 60 + (m || 0) + Math.round(hours * 60)) % (24 * 60);
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function buildDailyPlanSummary(input: {
  displayName: string;
  tdee: number;
  calorieBudget: number;
  meals: MealSuggestion[];
  workouts: WorkoutSuggestion[];
  eatingStyle?: EatingStyle | null;
  ifWindow?: { start: string; end: string; protocol: string } | null;
}): string {
  const meals = input.meals
    .map((m) => {
      const time = m.suggested_time ? ` ${m.suggested_time}` : "";
      return `• ${mealTypeLabel(m.meal_type)}${time}: ${m.suggestion} (~${m.calories} kcal)`;
    })
    .join("\n");
  const workouts = input.workouts
    .map((w) => `• ${w.title}: ${w.detail} (~${w.minutes} นาที)`)
    .join("\n");
  const lines = [
    `สวัสดี ${input.displayName} — แผนวันนี้จาก FitKub`,
    `แคลอรี/วัน: ${input.calorieBudget} kcal (TDEE ~${input.tdee})`,
  ];
  if (input.ifWindow) {
    lines.push(
      `IF ${input.ifWindow.protocol}: กิน ${input.ifWindow.start}–${input.ifWindow.end}`,
    );
  }
  lines.push("", "แนะนำมื้อ (ประมาณการ):", meals, "", "แนะนำออกกำลังกาย:", workouts);
  lines.push("", "ส่งรูปอาหารในแชทส่วนตัวกับบอทได้เลย — แก้ค่าได้ในแอป");
  return lines.join("\n");
}

export type MealSuggestion = {
  meal_type: string;
  suggestion: string;
  calories: number;
  suggested_time?: string;
};

export type WorkoutSuggestion = {
  title: string;
  detail: string;
  minutes: number;
};

export type SuggestedPlanPayload = {
  meals: MealSuggestion[];
  workouts: WorkoutSuggestion[];
  eatingStyle?: EatingStyle;
  ifWindow?: { start: string; end: string; protocol: string };
};

export function mealTypeLabel(mealType: string): string {
  const map: Record<string, string> = {
    breakfast: "เช้า",
    lunch: "กลางวัน",
    dinner: "เย็น",
    snack: "ของว่าง",
  };
  return map[mealType] || mealType;
}

export function eatingStyleLabel(style: string | null | undefined): string {
  return EATING_STYLE_OPTIONS.find((o) => o.id === style)?.labelTh || style || "—";
}

export function caloriePresetLabel(id: string | null | undefined): string {
  return CALORIE_GOAL_PRESETS.find((p) => p.id === id)?.labelTh || id || "—";
}

export function exerciseFrequencyLabel(id: string | null | undefined): string {
  return EXERCISE_FREQUENCY_OPTIONS.find((o) => o.id === id)?.labelTh || id || "—";
}

export function exerciseTypesLabel(types: string[] | null | undefined): string {
  if (!types?.length) return "—";
  return types
    .map((t) => EXERCISE_TYPE_OPTIONS.find((o) => o.id === t)?.labelTh || t)
    .join(", ");
}

/** Normalize legacy array or new { meals, workouts } shape. */
export function parseSuggestedPlan(raw: unknown): SuggestedPlanPayload {
  if (!raw) return { meals: [], workouts: [] };
  if (Array.isArray(raw)) {
    return { meals: raw as MealSuggestion[], workouts: [] };
  }
  if (typeof raw === "object") {
    const o = raw as SuggestedPlanPayload;
    return {
      meals: Array.isArray(o.meals) ? o.meals : [],
      workouts: Array.isArray(o.workouts) ? o.workouts : [],
      eatingStyle: o.eatingStyle,
      ifWindow: o.ifWindow,
    };
  }
  return { meals: [], workouts: [] };
}

export function defaultSuggestedMeals(calorieBudget: number): MealSuggestion[] {
  const breakfast = Math.round(calorieBudget * 0.25);
  const lunch = Math.round(calorieBudget * 0.35);
  const dinner = Math.round(calorieBudget * 0.3);
  const snack = Math.max(100, calorieBudget - breakfast - lunch - dinner);
  return [
    { meal_type: "breakfast", suggestion: "ข้าวโอ๊ต/ไข่ต้ม + ผลไม้", calories: breakfast },
    { meal_type: "lunch", suggestion: "ข้าว + โปรตีน + ผักครึ่งจาน", calories: lunch },
    { meal_type: "dinner", suggestion: "โปรตีนย่าง/ต้ม + ผัก", calories: dinner },
    { meal_type: "snack", suggestion: "โยเกิร์ตหรือผลไม้", calories: snack },
  ];
}

export function defaultSuggestedWorkouts(activity: ActivityLevel): WorkoutSuggestion[] {
  switch (activity) {
    case "sedentary":
      return [
        { title: "เดินเบา", detail: "เดินรอบบ้าน/ออฟฟิศ ต่อเนื่อง", minutes: 25 },
        { title: "ยืดเหยียด", detail: "คอ ไหล่ หลังส่วนล่าง", minutes: 10 },
      ];
    case "light":
      return [
        { title: "เดินเร็ว", detail: "เดินให้หายใจแรงขึ้นเล็กน้อย", minutes: 30 },
        { title: "บอดี้เวทเบา", detail: "สควอต / วอลล์พุชอัพ", minutes: 15 },
      ];
    case "moderate":
      return [
        { title: "คาร์ดิโอ", detail: "เดินเร็วหรือปั่นจักรยานเบา", minutes: 35 },
        { title: "แรงต้าน", detail: "สควอต แรง / แพลงก์", minutes: 20 },
      ];
    case "active":
      return [
        { title: "คาร์ดิโอ", detail: "วิ่งจ็อกหรือ HIIT เบา", minutes: 30 },
        { title: "แรงต้าน", detail: "ยกน้ำหนักหรือบอดี้เวทเต็มชุด", minutes: 25 },
      ];
    case "very_active":
      return [
        { title: "เทรนหลัก", detail: "คาร์ดิโอเข้มหรือกีฬาที่ชอบ", minutes: 40 },
        { title: "คูลดาวน์", detail: "ยืด + หายใจผ่อนคลาย", minutes: 15 },
      ];
    default:
      return [{ title: "เดิน", detail: "เดินให้ครบก้าว", minutes: 30 }];
  }
}
