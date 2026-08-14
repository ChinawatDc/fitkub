import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertAdminFromRequest } from "@/lib/admin";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups, userProfiles, users } from "@/lib/db/schema";

export const runtime = "nodejs";

const patchSchema = z.object({
  isAdmin: z.boolean().optional(),
  birthDate: z.string().optional(),
  gender: z.string().max(32).nullable().optional(),
  heightCm: z.number().min(100).max(250).nullable().optional(),
  startingWeightKg: z.number().min(20).max(300).nullable().optional(),
  currentWeightKg: z.number().min(20).max(300).nullable().optional(),
  targetWeightKg: z.number().min(20).max(300).nullable().optional(),
  activityLevel: z.string().max(64).nullable().optional(),
});

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  try {
    const { id } = await ctx.params;
    const db = getDb();
    const user = await db.query.users.findFirst({ where: eq(users.id, id) });
    if (!user) return NextResponse.json({ error: "ไม่พบผู้ใช้" }, { status: 404 });

    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, id),
    });

    const groups = await db
      .select({
        id: lineGroups.id,
        groupName: lineGroups.groupName,
        status: lineGroups.status,
        plan: lineGroups.plan,
        role: groupMembers.role,
      })
      .from(groupMembers)
      .innerJoin(lineGroups, eq(groupMembers.groupId, lineGroups.id))
      .where(eq(groupMembers.userId, id));

    return NextResponse.json({
      user: {
        id: user.id,
        lineUserId: user.lineUserId,
        displayName: user.displayName,
        isAdmin: user.isAdmin,
        createdAt: user.createdAt,
      },
      profile: profile ?? null,
      groups,
    });
  } catch (e) {
    return apiErrorResponse(e, "admin.users.detail");
  }
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  let admin: { user: { id: string } };
  try {
    admin = await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  try {
    const { id } = await ctx.params;
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const body = parsed.data;

    const db = getDb();
    const user = await db.query.users.findFirst({ where: eq(users.id, id) });
    if (!user) return NextResponse.json({ error: "ไม่พบผู้ใช้" }, { status: 404 });

    if (body.isAdmin !== undefined) {
      if (!body.isAdmin && id === admin.user.id) {
        return NextResponse.json({ error: "ถอดสิทธิ์ผู้ดูแลของตัวเองไม่ได้" }, { status: 400 });
      }
      await db
        .update(users)
        .set({ isAdmin: body.isAdmin, updatedAt: new Date() })
        .where(eq(users.id, id));
    }

    const hasProfilePatch =
      body.birthDate !== undefined ||
      body.gender !== undefined ||
      body.heightCm !== undefined ||
      body.startingWeightKg !== undefined ||
      body.currentWeightKg !== undefined ||
      body.targetWeightKg !== undefined ||
      body.activityLevel !== undefined;

    if (hasProfilePatch) {
      const existing = await db.query.userProfiles.findFirst({
        where: eq(userProfiles.userId, id),
      });
      const patch = {
        birthDate: body.birthDate !== undefined ? body.birthDate : (existing?.birthDate ?? null),
        gender: body.gender !== undefined ? body.gender : (existing?.gender ?? null),
        heightCm:
          body.heightCm !== undefined
            ? body.heightCm != null
              ? String(body.heightCm)
              : null
            : (existing?.heightCm ?? null),
        startingWeightKg:
          body.startingWeightKg !== undefined
            ? body.startingWeightKg != null
              ? String(body.startingWeightKg)
              : null
            : (existing?.startingWeightKg ?? null),
        currentWeightKg:
          body.currentWeightKg !== undefined
            ? body.currentWeightKg != null
              ? String(body.currentWeightKg)
              : null
            : (existing?.currentWeightKg ?? null),
        targetWeightKg:
          body.targetWeightKg !== undefined
            ? body.targetWeightKg != null
              ? String(body.targetWeightKg)
              : null
            : (existing?.targetWeightKg ?? null),
        activityLevel:
          body.activityLevel !== undefined ? body.activityLevel : (existing?.activityLevel ?? null),
        updatedAt: new Date(),
      };
      if (existing) {
        await db.update(userProfiles).set(patch).where(eq(userProfiles.userId, id));
      } else {
        await db.insert(userProfiles).values({
          userId: id,
          ...patch,
          onboardingCompleted: false,
          habitPingEnabled: true,
        });
      }
    }

    const updatedUser = await db.query.users.findFirst({ where: eq(users.id, id) });
    const profile = await db.query.userProfiles.findFirst({
      where: eq(userProfiles.userId, id),
    });
    return NextResponse.json({ ok: true, user: updatedUser, profile });
  } catch (e) {
    return apiErrorResponse(e, "admin.users.patch");
  }
}
