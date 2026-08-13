import {
  addHoursToTime,
  defaultSuggestedMeals,
  defaultSuggestedWorkouts,
  ifEatingHours,
  type ActivityLevel,
  type EatingStyle,
  type ExerciseFrequency,
  type ExerciseType,
  type IfProtocol,
  type MealSuggestion,
  type SuggestedPlanPayload,
  type WorkoutSuggestion,
} from "@/lib/nutrition/tdee";

export type PlanEngineInput = {
  calorieBudget: number;
  activityLevel: ActivityLevel;
  eatingStyle?: EatingStyle | null;
  ifProtocol?: IfProtocol | null;
  ifWindowStart?: string | null;
  exerciseFrequency?: ExerciseFrequency | null;
  exerciseTypes?: ExerciseType[] | null;
};

function normalizeStart(start: string | null | undefined): string {
  if (!start) return "12:00";
  const m = /^(\d{1,2}):(\d{2})/.exec(start);
  if (!m) return "12:00";
  return `${String(Number(m[1])).padStart(2, "0")}:${m[2]}`;
}

export function buildSuggestedPlan(input: PlanEngineInput): SuggestedPlanPayload {
  const style = input.eatingStyle || "normal_controlled";
  const meals = buildMeals(input.calorieBudget, style, input.ifProtocol, input.ifWindowStart);
  const workouts =
    input.exerciseTypes?.length || input.exerciseFrequency
      ? buildWorkouts(input.exerciseTypes || ["cardio"], input.exerciseFrequency || "1_3_per_week")
      : defaultSuggestedWorkouts(input.activityLevel);

  const payload: SuggestedPlanPayload = {
    meals,
    workouts,
    eatingStyle: style,
  };

  if (style === "if") {
    const protocol = input.ifProtocol || "16:8";
    const start = normalizeStart(input.ifWindowStart);
    const end = addHoursToTime(start, ifEatingHours(protocol));
    payload.ifWindow = { start, end, protocol };
  }

  return payload;
}

function buildMeals(
  budget: number,
  style: EatingStyle,
  ifProtocol: IfProtocol | null | undefined,
  ifWindowStart: string | null | undefined,
): MealSuggestion[] {
  if (style === "clean") {
    const breakfast = Math.round(budget * 0.25);
    const lunch = Math.round(budget * 0.35);
    const dinner = Math.round(budget * 0.3);
    const snack = Math.max(80, budget - breakfast - lunch - dinner);
    return [
      {
        meal_type: "breakfast",
        suggestion: "ไข่ต้ม/อกไก่ + ผักใบเขียว + ผลไม้ไม่หวานจัด",
        calories: breakfast,
      },
      {
        meal_type: "lunch",
        suggestion: "ข้าวกล้อง + โปรตีนย่าง/นึ่ง + ผักครึ่งจาน (ลดน้ำมัน)",
        calories: lunch,
      },
      {
        meal_type: "dinner",
        suggestion: "สลัดโปรตีนหรือต้มจืดใส่มะเขือเทศ/ผัก",
        calories: dinner,
      },
      {
        meal_type: "snack",
        suggestion: "กรีกโยเกิร์ตหรือถั่วไม่ใส่เกลือ",
        calories: snack,
      },
    ];
  }

  if (style === "if") {
    const protocol = ifProtocol || "16:8";
    const start = normalizeStart(ifWindowStart);
    const hours = ifEatingHours(protocol);
    const mid = addHoursToTime(start, hours / 2);
    const endNear = addHoursToTime(start, Math.max(1, hours - 1));
    if (protocol === "18:6") {
      const a = Math.round(budget * 0.45);
      const b = budget - a;
      return [
        {
          meal_type: "lunch",
          suggestion: "มื้อเปิดหน้าต่าง: โปรตีน + คาร์บช้า + ผัก",
          calories: a,
          suggested_time: start,
        },
        {
          meal_type: "dinner",
          suggestion: "มื้อปิดหน้าต่าง: โปรตีน + ผัก (ของว่างหวานน้อย)",
          calories: b,
          suggested_time: endNear,
        },
      ];
    }
    const lunch = Math.round(budget * 0.4);
    const snack = Math.round(budget * 0.15);
    const dinner = budget - lunch - snack;
    return [
      {
        meal_type: "lunch",
        suggestion: "เปิดหน้าต่าง IF: ข้าว/มัน + โปรตีน + ผัก",
        calories: lunch,
        suggested_time: start,
      },
      {
        meal_type: "snack",
        suggestion: "ของว่างในช่วงกิน: ผลไม้หรือโยเกิร์ต",
        calories: snack,
        suggested_time: mid,
      },
      {
        meal_type: "dinner",
        suggestion: "มื้อเย็นก่อนปิดหน้าต่าง: โปรตีน + ผัก",
        calories: dinner,
        suggested_time: endNear,
      },
    ];
  }

  return defaultSuggestedMeals(budget);
}

function buildWorkouts(
  types: ExerciseType[],
  frequency: ExerciseFrequency,
): WorkoutSuggestion[] {
  const minutes =
    frequency === "daily" ? 25 : frequency === "4_5_per_week" ? 35 : 40;
  const out: WorkoutSuggestion[] = [];
  const set = new Set(types);

  if (set.has("running")) {
    out.push({
      title: "วิ่ง",
      detail:
        frequency === "daily"
          ? "จ็อกเบาหรือเดินสลับวิ่ง"
          : "วิ่งต่อเนื่องหรือ interval เบา",
      minutes: Math.round(minutes * 0.7),
    });
  }
  if (set.has("cardio") && !set.has("running")) {
    out.push({
      title: "คาร์ดิโอ",
      detail: "เดินเร็ว / ปั่น / กระโดดเชือกเบา",
      minutes,
    });
  } else if (set.has("cardio") && set.has("running")) {
    out.push({
      title: "คาร์ดิโอเสริม",
      detail: "เดินเร็วหรือปั่นคูลดาวน์",
      minutes: 15,
    });
  }
  if (set.has("weights")) {
    out.push({
      title: "เวท / แรงต้าน",
      detail:
        frequency === "1_3_per_week"
          ? "ฟูลบอดี้: สควอต แรงกด แพลงก์"
          : "แยกมัดกล้ามเนื้อหรือบอดี้เวท 2–3 ท่า",
      minutes: frequency === "daily" ? 20 : 30,
    });
  }
  if (out.length === 0) {
    out.push({ title: "เคลื่อนไหว", detail: "เดินให้ครบก้าว", minutes: 30 });
  }
  return out.slice(0, 3);
}

/** True if IF eating window end is within ±1h of current Bangkok wall time (~cron 20:00). */
export function shouldRemindIfWindowClose(input: {
  eatingStyle?: string | null;
  ifProtocol?: string | null;
  ifWindowStart?: string | null;
  nowHhMm?: string;
}): boolean {
  if (input.eatingStyle !== "if") return false;
  const protocol = (input.ifProtocol as IfProtocol) || "16:8";
  const start = normalizeStart(input.ifWindowStart);
  const end = addHoursToTime(start, ifEatingHours(protocol));
  const now = input.nowHhMm || bangkokHourMinute();
  const endMin = timeToMinutes(end);
  const nowMin = timeToMinutes(now);
  const diff = Math.abs(endMin - nowMin);
  const wrap = Math.min(diff, 24 * 60 - diff);
  return wrap <= 60 || (nowMin >= endMin && nowMin - endMin <= 60);
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function bangkokHourMinute(d = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Bangkok",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function formatIfWindowLine(payload: SuggestedPlanPayload): string | null {
  if (!payload.ifWindow) return null;
  const w = payload.ifWindow;
  return `IF ${w.protocol}: กิน ${w.start}–${w.end}`;
}
