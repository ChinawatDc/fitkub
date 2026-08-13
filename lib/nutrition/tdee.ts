export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export type Gender = "male" | "female" | "other";

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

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

export function calcCalorieBudget(input: {
  tdee: number;
  currentWeightKg: number;
  targetWeightKg: number;
  targetDate: string | null;
  gender: Gender;
}): { budget: number; deficit: number } {
  const { tdee, currentWeightKg, targetWeightKg, targetDate, gender } = input;
  const minBudget = gender === "male" ? 1500 : gender === "female" ? 1200 : 1300;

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
    // ~7700 kcal per kg
    deficit = Math.min(750, Math.max(250, Math.round((kgToLose * 7700) / (weeks * 7))));
  }

  const budget = Math.max(minBudget, Math.round(tdee - deficit));
  return { budget, deficit: Math.max(0, tdee - budget) };
}

export function buildDailyPlanSummary(input: {
  displayName: string;
  tdee: number;
  calorieBudget: number;
  meals: MealSuggestion[];
  workouts: WorkoutSuggestion[];
}): string {
  const meals = input.meals
    .map((m) => `• ${mealTypeLabel(m.meal_type)}: ${m.suggestion} (~${m.calories} kcal)`)
    .join("\n");
  const workouts = input.workouts
    .map((w) => `• ${w.title}: ${w.detail} (~${w.minutes} นาที)`)
    .join("\n");
  return [
    `สวัสดี ${input.displayName} — แผนวันนี้จาก FitKub`,
    `งบแคลอรี่: ${input.calorieBudget} kcal (TDEE ~${input.tdee})`,
    "",
    "แนะนำมื้อ (ประมาณการ):",
    meals,
    "",
    "แนะนำออกกำลังกาย:",
    workouts,
    "",
    "ส่งรูปอาหารในกลุ่ม LINE ได้เลย — แก้ค่าได้ในแอป",
  ].join("\n");
}

export type MealSuggestion = {
  meal_type: string;
  suggestion: string;
  calories: number;
};

export type WorkoutSuggestion = {
  title: string;
  detail: string;
  minutes: number;
};

export type SuggestedPlanPayload = {
  meals: MealSuggestion[];
  workouts: WorkoutSuggestion[];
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

/** Normalize legacy array or new { meals, workouts } shape. */
export function parseSuggestedPlan(raw: unknown): SuggestedPlanPayload {
  if (!raw) return { meals: [], workouts: [] };
  if (Array.isArray(raw)) {
    return { meals: raw as MealSuggestion[], workouts: [] };
  }
  if (typeof raw === "object") {
    const o = raw as { meals?: MealSuggestion[]; workouts?: WorkoutSuggestion[] };
    return {
      meals: Array.isArray(o.meals) ? o.meals : [],
      workouts: Array.isArray(o.workouts) ? o.workouts : [],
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
