import { describe, expect, it } from "vitest";
import {
  addHoursToTime,
  ageFromBirthDate,
  budgetFromPreset,
  calcBmr,
  calcCalorieBudget,
  calcTdee,
  caloriePresetLabel,
  defaultCalorieGoalPreset,
  defaultSuggestedMeals,
  defaultSuggestedWorkouts,
  eatingStyleLabel,
  exerciseFrequencyLabel,
  exerciseTypesLabel,
  ifEatingHours,
  mapActivityToExerciseFrequency,
  mealTypeLabel,
  minCalorieFloor,
  parseSuggestedPlan,
} from "@/lib/nutrition/tdee";

describe("calcBmr Mifflin-St Jeor", () => {
  const base = { weightKg: 70, heightCm: 175, ageYears: 30 };
  it("male", () => {
    expect(calcBmr({ ...base, gender: "male" })).toBe(10 * 70 + 6.25 * 175 - 5 * 30 + 5);
  });
  it("female", () => {
    expect(calcBmr({ ...base, gender: "female" })).toBe(10 * 70 + 6.25 * 175 - 5 * 30 - 161);
  });
  it("other", () => {
    expect(calcBmr({ ...base, gender: "other" })).toBe(10 * 70 + 6.25 * 175 - 5 * 30 - 78);
  });
});

describe("calcTdee", () => {
  it("rounds sedentary", () => {
    expect(calcTdee(1600, "sedentary")).toBe(Math.round(1600 * 1.2));
  });
});

describe("calorie floors and presets", () => {
  it("minCalorieFloor", () => {
    expect(minCalorieFloor("male")).toBe(1500);
    expect(minCalorieFloor("female")).toBe(1200);
    expect(minCalorieFloor("other")).toBe(1300);
  });
  it("budgetFromPreset respects floor", () => {
    const low = budgetFromPreset(1000, "aggressive_loss", "male");
    expect(low.budget).toBe(1500);
    expect(low.deficit).toBe(0);
  });
  it("budgetFromPreset loss from high tdee", () => {
    const r = budgetFromPreset(2500, "loss", "male");
    expect(r.budget).toBe(Math.round(2500 * 0.82));
    expect(r.pctOfTdee).toBe(0.82);
  });
  it("defaultCalorieGoalPreset", () => {
    expect(defaultCalorieGoalPreset(80, 70)).toBe("mild_loss");
    expect(defaultCalorieGoalPreset(60, 70)).toBe("mild_gain");
    expect(defaultCalorieGoalPreset(70, 70)).toBe("maintain");
  });
  it("calcCalorieBudget uses preset when given", () => {
    const r = calcCalorieBudget({
      tdee: 2200,
      currentWeightKg: 80,
      targetWeightKg: 70,
      targetDate: null,
      gender: "male",
      presetId: "maintain",
    });
    expect(r.budget).toBe(2200);
  });
});

describe("ageFromBirthDate", () => {
  it("has not had birthday yet this year", () => {
    expect(ageFromBirthDate("2000-12-31", new Date("2026-01-01"))).toBe(25);
  });
  it("floors at 15", () => {
    expect(ageFromBirthDate("2020-01-01", new Date("2026-08-14"))).toBe(15);
  });
});

describe("time and IF helpers", () => {
  it("ifEatingHours", () => {
    expect(ifEatingHours("18:6")).toBe(6);
    expect(ifEatingHours("16:8")).toBe(8);
    expect(ifEatingHours(null)).toBe(8);
  });
  it("addHoursToTime wraps midnight", () => {
    expect(addHoursToTime("20:00", 6)).toBe("02:00");
    expect(addHoursToTime("12:00", 8)).toBe("20:00");
  });
  it("mapActivityToExerciseFrequency", () => {
    expect(mapActivityToExerciseFrequency("sedentary")).toBe("1_3_per_week");
    expect(mapActivityToExerciseFrequency("moderate")).toBe("4_5_per_week");
    expect(mapActivityToExerciseFrequency("active")).toBe("daily");
  });
});

describe("parseSuggestedPlan", () => {
  it("handles null array object", () => {
    expect(parseSuggestedPlan(null)).toEqual({ meals: [], workouts: [] });
    expect(parseSuggestedPlan([{ meal_type: "lunch", suggestion: "x", calories: 1 }]).meals).toHaveLength(1);
    expect(
      parseSuggestedPlan({ meals: [{ meal_type: "a", suggestion: "b", calories: 1 }], workouts: [] }).meals[0]
        .suggestion,
    ).toBe("b");
    expect(parseSuggestedPlan("nope")).toEqual({ meals: [], workouts: [] });
  });
});

describe("defaults and labels", () => {
  it("defaultSuggestedMeals sum to budget", () => {
    const meals = defaultSuggestedMeals(1800);
    const sum = meals.reduce((a, m) => a + m.calories, 0);
    expect(sum).toBe(1800);
    expect(meals.map((m) => m.meal_type)).toEqual(["breakfast", "lunch", "dinner", "snack"]);
  });
  it("defaultSuggestedWorkouts by activity", () => {
    expect(defaultSuggestedWorkouts("sedentary")[0].title).toBe("เดินเบา");
    expect(defaultSuggestedWorkouts("very_active").length).toBe(2);
  });
  it("labels", () => {
    expect(mealTypeLabel("breakfast")).toBe("เช้า");
    expect(mealTypeLabel("unknown")).toBe("unknown");
    expect(eatingStyleLabel("if")).toBe("กิน IF");
    expect(caloriePresetLabel("loss")).toBe("ลดน้ำหนัก");
    expect(exerciseFrequencyLabel("daily")).toBe("ทุกวัน");
    expect(exerciseTypesLabel(["running", "weights"])).toContain("วิ่ง");
    expect(exerciseTypesLabel([])).toBe("—");
  });
});
