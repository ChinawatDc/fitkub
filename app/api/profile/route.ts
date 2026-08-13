import { eq } from "drizzle-orm";
import { after, NextResponse } from "next/server";
import { trackEvent } from "@/lib/analytics";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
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
} from "@/lib/nutrition/tdee";
import { captureException } from "@/lib/sentry";

const PRESET_IDS = new Set(CALORIE_GOAL_PRESETS.map((p) => p.id));
const EATING_IDS = new Set(EATING_STYLE_OPTIONS.map((o) => o.id));
const FREQ_IDS = new Set(EXERCISE_FREQUENCY_OPTIONS.map((o) => o.id));
const TYPE_IDS = new Set(EXERCISE_TYPE_OPTIONS.map((o) => o.id));

function normalizeIfStart(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  return `${String(Number(m[1])).padStart(2, "0")}:${m[2]}:00`;
}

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
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return lineAuthErrorResponse(e);
  }
}

export async function PUT(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const body = (await req.json()) as {
      birthDate?: string;
      gender?: string;
      heightCm?: number;
      startingWeightKg?: number;
      currentWeightKg?: number;
      targetWeightKg?: number;
      targetDate?: string | null;
      activityLevel?: string;
      calorieGoalPreset?: string | null;
      eatingStyle?: string | null;
      ifProtocol?: string | null;
      ifWindowStart?: string | null;
      exerciseFrequency?: string | null;
      exerciseTypes?: string[] | null;
      occupation?: string;
      allergies?: string[];
      medicalConditions?: string[];
      dietaryPreferences?: string[];
      notes?: string;
      habitPingEnabled?: boolean;
      complete?: boolean;
    };

    const db = getDb();
    const existing = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, user.id),
    });

    const wasComplete = Boolean(existing?.onboardingCompleted);
    const willComplete = body.complete ?? existing?.onboardingCompleted ?? false;

    const calorieGoalPreset =
      body.calorieGoalPreset !== undefined
        ? body.calorieGoalPreset
        : (existing?.calorieGoalPreset ?? null);
    if (calorieGoalPreset && !PRESET_IDS.has(calorieGoalPreset as CalorieGoalPresetId)) {
      return NextResponse.json({ error: "invalid calorieGoalPreset" }, { status: 400 });
    }

    const eatingStyle =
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

    const exerciseFrequency =
      body.exerciseFrequency !== undefined
        ? body.exerciseFrequency
        : (existing?.exerciseFrequency ?? null);
    if (exerciseFrequency && !FREQ_IDS.has(exerciseFrequency as ExerciseFrequency)) {
      return NextResponse.json({ error: "invalid exerciseFrequency" }, { status: 400 });
    }

    const exerciseTypes =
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
        return NextResponse.json({ error: "eatingStyle required" }, { status: 400 });
      }
      if (!exerciseFrequency) {
        return NextResponse.json({ error: "exerciseFrequency required" }, { status: 400 });
      }
      if (!exerciseTypes?.length) {
        return NextResponse.json({ error: "select at least one exercise type" }, { status: 400 });
      }
      if (!calorieGoalPreset) {
        return NextResponse.json({ error: "calorieGoalPreset required" }, { status: 400 });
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
      habitPingEnabled:
        body.habitPingEnabled ?? existing?.habitPingEnabled ?? true,
      onboardingCompleted: willComplete,
      updatedAt: new Date(),
    };

    if (existing) {
      await db.update(userProfiles).set(patch).where(eq(userProfiles.userId, user.id));
    } else {
      await db.insert(userProfiles).values({ userId: user.id, ...patch });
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
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
