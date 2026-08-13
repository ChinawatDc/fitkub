import { and, count, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups } from "@/lib/db/schema";

export const FREE_MEMBER_LIMIT = 2;
export const PRO_MEMBER_LIMIT = 20;

export class TenantError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.status = status;
  }
}

export async function assertGroupMember(userId: string, groupId: string) {
  const db = getDb();
  const membership = await db.query.groupMembers.findFirst({
    where: and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)),
  });
  if (!membership) {
    throw new TenantError("Not a member of this group", 403);
  }
  return membership;
}

export async function getGroupWithMemberCount(groupId: string) {
  const db = getDb();
  const group = await db.query.lineGroups.findFirst({
    where: eq(lineGroups.id, groupId),
  });
  if (!group) return null;
  const [{ value }] = await db
    .select({ value: count() })
    .from(groupMembers)
    .where(eq(groupMembers.groupId, groupId));
  return { group, memberCount: Number(value || 0) };
}

export function memberLimitForPlan(plan: string | null | undefined) {
  return plan === "pro" ? PRO_MEMBER_LIMIT : FREE_MEMBER_LIMIT;
}

/** Returns null if OK, or Thai message if blocked. */
export async function entitlementBlockReason(groupId: string): Promise<string | null> {
  const info = await getGroupWithMemberCount(groupId);
  if (!info) return "ไม่พบกลุ่ม";
  const limit = memberLimitForPlan(info.group.plan);
  if (info.memberCount > limit) {
    return `กลุ่มแผน ${info.group.plan} เกินลิมิตสมาชิก (${info.memberCount}/${limit}) — ติดต่อแอดมินอัปเกรด`;
  }
  return null;
}

export async function listActiveGroupsForUser(userId: string) {
  const db = getDb();
  const memberships = await db
    .select({
      groupId: lineGroups.id,
      lineGroupId: lineGroups.lineGroupId,
      groupName: lineGroups.groupName,
      status: lineGroups.status,
    })
    .from(groupMembers)
    .innerJoin(lineGroups, eq(groupMembers.groupId, lineGroups.id))
    .where(and(eq(groupMembers.userId, userId), eq(lineGroups.status, "active")));
  return memberships;
}

export async function assertCanAddMember(groupId: string) {
  const info = await getGroupWithMemberCount(groupId);
  if (!info) throw new TenantError("Group not found", 404);
  const limit = memberLimitForPlan(info.group.plan);
  if (info.memberCount >= limit) {
    throw new TenantError(
      `แผน ${info.group.plan} รับสมาชิกได้สูงสุด ${limit} คน — ขออัปเกรดจากแอดมิน`,
      403,
    );
  }
  return info;
}
