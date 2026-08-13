import { eq } from "drizzle-orm";
import { after, NextResponse } from "next/server";
import { trackEvent } from "@/lib/analytics";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { generateDailyPlanAfterOnboarding, generateDailyPlanForUser } from "@/lib/nutrition/plans";
import { captureException } from "@/lib/sentry";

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
      targetDate?: string;
      activityLevel?: string;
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
      targetDate: body.targetDate ?? existing?.targetDate ?? null,
      activityLevel: body.activityLevel ?? existing?.activityLevel ?? null,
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
