import { eq } from "drizzle-orm";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { trackEvent } from "@/lib/analytics";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { generateDailyPlanAfterOnboarding, generateDailyPlanForUser } from "@/lib/nutrition/plans";
import {
  CALORIE_GOAL_PRESETS,
  EATING_STYLE_OPTIONS,
  EXERCISE_FREQUENCY_OPTIONS,
  EXERCISE_TYPE_OPTIONS,
  type CalorieGoalPresetId,
  type EatingStyle,
  type ExerciseFrequency,
  type ExerciseType,
  type IfProtocol,
  defaultCalorieGoalPreset,
} from "@/lib/nutrition/tdee";
import { setHabitPingEnabled } from "@/lib/notifications/prefs";
import { captureException } from "@/lib/sentry";
import { normalizeIfStart } from "@/lib/time-hhmm";

const PRESET_IDS = new Set(CALORIE_GOAL_PRESETS.map((p) => p.id));
const EATING_IDS = new Set(EATING_STYLE_OPTIONS.map((o) => o.id));
const FREQ_IDS = new Set(EXERCISE_FREQUENCY_OPTIONS.map((o) => o.id));
const TYPE_IDS = new Set(EXERCISE_TYPE_OPTIONS.map((o) => o.id));

const putSchema = z.object({
  birthDate: z.string().optional(),
  gender: z.string().max(32).optional(),
  heightCm: z.number().min(100).max(250).optional(),
  startingWeightKg: z.number().min(20).max(300).optional(),
  currentWeightKg: z.number().min(20).max(300).optional(),
  targetWeightKg: z.number().min(20).max(300).optional(),
  targetDate: z.string().nullable().optional(),
  activityLevel: z.string().max(64).optional(),
  calorieGoalPreset: z.string().nullable().optional(),
  eatingStyle: z.string().nullable().optional(),
  ifProtocol: z.string().nullable().optional(),
  ifWindowStart: z.string().nullable().optional(),
  exerciseFrequency: z.string().nullable().optional(),
  exerciseTypes: z.array(z.string()).nullable().optional(),
  occupation: z.string().max(200).optional(),
  allergies: z.array(z.string()).optional(),
  medicalConditions: z.array(z.string()).optional(),
  dietaryPreferences: z.array(z.string()).optional(),
  notes: z.string().max(2000).optional(),
  habitPingEnabled: z.boolean().optional(),
  complete: z.boolean().optional(),
});

function normalizeExerciseTypes(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  const types = raw.filter((t): t is ExerciseType => typeof t === "string" && TYPE_IDS.has(t as ExerciseType));
  return types.length ? [...new Set(types)] : null;
}

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const db = getDb();
    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });
    return NextResponse.json({ user, profile });
  } catch (e) {
    return apiErrorResponse(e, "profile.get");
  }
}

export async function PUT(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const parsed = putSchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const body = parsed.data;

    const db = getDb();
    const existing = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });

    const wasComplete = Boolean(existing?.onboardingCompleted);
    const willComplete = body.complete ?? existing?.onboardingCompleted ?? false;

    let calorieGoalPreset =
      body.calorieGoalPreset !== undefined
        ? body.calorieGoalPreset
        : (existing?.calorieGoalPreset ?? null);
    if (calorieGoalPreset && !PRESET_IDS.has(calorieGoalPreset as CalorieGoalPresetId)) {
      return NextResponse.json({ error: "invalid calorieGoalPreset" }, { status: 400 });
    }

    let eatingStyle =
      body.eatingStyle !== undefined ? body.eatingStyle : (existing?.eatingStyle ?? null);
    if (eatingStyle && !EATING_IDS.has(eatingStyle as EatingStyle)) {
      return NextResponse.json({ error: "invalid eatingStyle" }, { status: 400 });
    }

    let ifProtocol =
      body.ifProtocol !== undefined ? body.ifProtocol : (existing?.ifProtocol ?? null);
    if (ifProtocol && ifProtocol !== "16:8" && ifProtocol !== "18:6") {
      return NextResponse.json({ error: "invalid ifProtocol" }, { status: 400 });
    }

    let ifWindowStart =
      body.ifWindowStart !== undefined
        ? normalizeIfStart(body.ifWindowStart)
        : (existing?.ifWindowStart ?? null);

    let exerciseFrequency =
      body.exerciseFrequency !== undefined
        ? body.exerciseFrequency
        : (existing?.exerciseFrequency ?? null);
    if (exerciseFrequency && !FREQ_IDS.has(exerciseFrequency as ExerciseFrequency)) {
      return NextResponse.json({ error: "invalid exerciseFrequency" }, { status: 400 });
    }

    let exerciseTypes =
      body.exerciseTypes !== undefined
        ? normalizeExerciseTypes(body.exerciseTypes)
        : (existing?.exerciseTypes ?? null);

    if (eatingStyle === "if") {
      ifProtocol = (ifProtocol as IfProtocol) || "16:8";
      ifWindowStart = ifWindowStart || "12:00:00";
    } else if (body.eatingStyle !== undefined && eatingStyle !== "if") {
      ifProtocol = null;
      ifWindowStart = null;
    }

    if (willComplete && body.complete === true) {
      if (!eatingStyle) {
        eatingStyle = "normal_controlled";
      }
      if (!exerciseFrequency) {
        exerciseFrequency = "1_3_per_week";
      }
      if (!exerciseTypes?.length) {
        exerciseTypes = ["cardio"];
      }
      if (!calorieGoalPreset) {
        const cur = Number(body.currentWeightKg ?? existing?.currentWeightKg ?? 0);
        const tgt = Number(body.targetWeightKg ?? existing?.targetWeightKg ?? cur);
        calorieGoalPreset =
          cur > 0 && tgt > 0 ? defaultCalorieGoalPreset(cur, tgt) : "mild_loss";
      }
    }

    const patch = {
      birthDate: body.birthDate ?? existing?.birthDate ?? null,
      gender: body.gender ?? existing?.gender ?? null,
      heightCm:
        body.heightCm != null ? String(body.heightCm) : (existing?.heightCm ?? null),
      startingWeightKg:
        body.startingWeightKg != null
          ? String(body.startingWeightKg)
          : (existing?.startingWeightKg ?? null),
      currentWeightKg:
        body.currentWeightKg != null
          ? String(body.currentWeightKg)
          : (existing?.currentWeightKg ?? null),
      targetWeightKg:
        body.targetWeightKg != null
          ? String(body.targetWeightKg)
          : (existing?.targetWeightKg ?? null),
      targetDate:
        body.targetDate !== undefined ? body.targetDate : (existing?.targetDate ?? null),
      activityLevel: body.activityLevel ?? existing?.activityLevel ?? null,
      calorieGoalPreset,
      eatingStyle,
      ifProtocol,
      ifWindowStart,
      exerciseFrequency,
      exerciseTypes,
      occupation: body.occupation ?? existing?.occupation ?? null,
      allergies: body.allergies ?? existing?.allergies ?? null,
      medicalConditions: body.medicalConditions ?? existing?.medicalConditions ?? null,
      dietaryPreferences: body.dietaryPreferences ?? existing?.dietaryPreferences ?? null,
      notes: body.notes ?? existing?.notes ?? null,
      onboardingCompleted: willComplete,
      updatedAt: new Date(),
    };

    if (existing) {
      await db.update(userProfiles).set(patch).where(eq(userProfiles.userId, user.id));
    } else {
      await db.insert(userProfiles).values({
        userId: user.id,
        ...patch,
        habitPingEnabled: true,
      });
    }

    if (body.habitPingEnabled != null) {
      await setHabitPingEnabled(user.id, body.habitPingEnabled);
    }

    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });

    const becomingComplete = !wasComplete && Boolean(willComplete);
    if (becomingComplete) {
      after(async () => {
        try {
          await generateDailyPlanAfterOnboarding(user.id);
          await trackEvent("onboarding_completed", { userId: user.id });
        } catch (e) {
          await captureException(e, { route: "profile.onboard.daily_plan" });
        }
      });
    } else if (willComplete && body.complete === true) {
      after(async () => {
        try {
          await generateDailyPlanForUser(user.id);
        } catch (e) {
          await captureException(e, { route: "profile.refresh.daily_plan" });
        }
      });
    }

    return NextResponse.json({ ok: true, profile });
  } catch (e) {
    return apiErrorResponse(e, "profile.put");
  }
}
