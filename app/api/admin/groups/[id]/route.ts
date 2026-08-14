import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups, userProfiles, users } from "@/lib/db/schema";
import { memberLimitForPlan } from "@/lib/tenant";

export const runtime = "nodejs";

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
    const group = await db.query.lineGroups.findFirst({
      where: eq(lineGroups.id, id),
    });
    if (!group) return NextResponse.json({ error: "ไม่พบกลุ่ม" }, { status: 404 });

    const rows = await db
      .select({
        membershipId: groupMembers.id,
        userId: users.id,
        role: groupMembers.role,
        joinedAt: groupMembers.joinedAt,
        displayName: users.displayName,
        lineUserId: users.lineUserId,
        isAdmin: users.isAdmin,
        onboardingCompleted: userProfiles.onboardingCompleted,
      })
      .from(groupMembers)
      .innerJoin(users, eq(groupMembers.userId, users.id))
      .leftJoin(userProfiles, eq(userProfiles.userId, users.id))
      .where(eq(groupMembers.groupId, id));

    return NextResponse.json({
      group: {
        id: group.id,
        lineGroupId: group.lineGroupId,
        groupName: group.groupName,
        status: group.status,
        plan: group.plan,
        planPeriodEnd: group.planPeriodEnd,
        verifiedAt: group.verifiedAt,
        verificationExpiresAt: group.verificationExpiresAt,
        createdAt: group.createdAt,
        memberLimit: memberLimitForPlan(group.plan),
      },
      members: rows.map((r) => ({
        membershipId: r.membershipId,
        userId: r.userId,
        role: r.role,
        joinedAt: r.joinedAt,
        displayName: r.displayName,
        lineUserId: r.lineUserId,
        isAdmin: r.isAdmin,
        onboardingCompleted: r.onboardingCompleted ?? false,
      })),
    });
  } catch (e) {
    return apiErrorResponse(e, "admin.groups.detail");
  }
}
