import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";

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
      onboardingCompleted: body.complete ?? existing?.onboardingCompleted ?? false,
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
    return NextResponse.json({ ok: true, profile });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
