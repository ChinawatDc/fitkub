import { and, count, eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups } from "@/lib/db/schema";
import { getGroupMemberUserIds } from "@/lib/line/client";
import { upsertUserByLineId } from "@/lib/users";

export const PLAN_IDS = ["free", "go", "plus", "pro"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export type FeatureAccess = boolean | "trial";

export type PlanFeatures = {
  members: number;
  pdf: FeatureAccess;
  exerciseUpload: FeatureAccess;
  aiMenu: FeatureAccess;
  labelTh: string;
};

export const PLAN_FEATURES: Record<PlanId, PlanFeatures> = {
  free: {
    members: 2,
    pdf: false,
    exerciseUpload: "trial",
    aiMenu: "trial",
    labelTh: "Free",
  },
  go: {
    members: 4,
    pdf: true,
    exerciseUpload: "trial",
    aiMenu: "trial",
    labelTh: "Go",
  },
  plus: {
    members: 10,
    pdf: true,
    exerciseUpload: true,
    aiMenu: true,
    labelTh: "Plus",
  },
  pro: {
    members: 20,
    pdf: true,
    exerciseUpload: true,
    aiMenu: true,
    labelTh: "Pro",
  },
};

export const TRIAL_DAYS = 7;

/** @deprecated use PLAN_FEATURES.free.members */
export const FREE_MEMBER_LIMIT = PLAN_FEATURES.free.members;
/** @deprecated use PLAN_FEATURES.pro.members */
export const PRO_MEMBER_LIMIT = PLAN_FEATURES.pro.members;

export class TenantError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.status = status;
  }
}

export function normalizePlan(plan: string | null | undefined): PlanId {
  if (plan === "go" || plan === "plus" || plan === "pro") return plan;
  return "free";
}

export function planFeatures(plan: string | null | undefined): PlanFeatures {
  return PLAN_FEATURES[normalizePlan(plan)];
}

export function memberLimitForPlan(plan: string | null | undefined) {
  return planFeatures(plan).members;
}

type GroupLike = {
  plan: string;
  verifiedAt?: Date | null;
  createdAt?: Date | null;
};

export function trialAnchorDate(group: GroupLike): Date {
  return group.verifiedAt ?? group.createdAt ?? new Date(0);
}

export function trialEndsAt(group: GroupLike): Date {
  const start = trialAnchorDate(group);
  return new Date(start.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
}

export function isWithinTrial(group: GroupLike, now = new Date()): boolean {
  return now.getTime() < trialEndsAt(group).getTime();
}

function resolveAccess(access: FeatureAccess, group: GroupLike, now = new Date()): boolean {
  if (access === true) return true;
  if (access === false) return false;
  return isWithinTrial(group, now);
}

export function canExportPdf(group: GroupLike, now = new Date()): boolean {
  return resolveAccess(planFeatures(group.plan).pdf, group, now);
}

export function canUseExerciseUpload(group: GroupLike, now = new Date()): boolean {
  return resolveAccess(planFeatures(group.plan).exerciseUpload, group, now);
}

export function canUseAiMenu(group: GroupLike, now = new Date()): boolean {
  return resolveAccess(planFeatures(group.plan).aiMenu, group, now);
}

export function exerciseUploadBlockReason(group: GroupLike): string | null {
  if (canUseExerciseUpload(group)) return null;
  const plan = normalizePlan(group.plan);
  if (planFeatures(plan).exerciseUpload === "trial") {
    return "หมดช่วงทดลอง 7 วันสำหรับอัปโหลดออกกำลัง — อัปเกรด Plus/Pro ที่หน้าสมาชิกภาพ";
  }
  return "แผนนี้ยังไม่อนุญาตอัปโหลดออกกำลัง — ดูหน้าสมาชิกภาพ";
}

export function aiMenuBlockReason(group: GroupLike): string | null {
  if (canUseAiMenu(group)) return null;
  return null; // soft: fall back to template, no hard block
}

export function pdfBlockReason(group: GroupLike): string | null {
  if (canExportPdf(group)) return null;
  return "แผน Free ยังไม่มีรายงาน PDF — อัปเกรด Go ขึ้นไปที่หน้าสมาชิกภาพ";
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
      plan: lineGroups.plan,
      verifiedAt: lineGroups.verifiedAt,
      createdAt: lineGroups.createdAt,
      planPeriodEnd: lineGroups.planPeriodEnd,
    })
    .from(groupMembers)
    .innerJoin(lineGroups, eq(groupMembers.groupId, lineGroups.id))
    .where(and(eq(groupMembers.userId, userId), eq(lineGroups.status, "active")));
  return memberships;
}

export async function primaryActiveGroupForUser(userId: string) {
  const groups = await listActiveGroupsForUser(userId);
  return groups[0] ?? null;
}

/** Upsert LINE user and add to group_members if under plan limit. */
export async function ensureUserInGroup(input: {
  groupId: string;
  lineUserId: string;
  role?: string;
}): Promise<{ added: boolean; userId: string; skippedReason?: string }> {
  const user = await upsertUserByLineId({ lineUserId: input.lineUserId });
  const db = getDb();
  const existing = await db.query.groupMembers.findFirst({
    where: and(eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, user.id)),
  });
  if (existing) {
    return { added: false, userId: user.id };
  }
  try {
    await assertCanAddMember(input.groupId);
  } catch (e) {
    return {
      added: false,
      userId: user.id,
      skippedReason: e instanceof TenantError ? e.message : "member limit",
    };
  }
  await db.insert(groupMembers).values({
    groupId: input.groupId,
    userId: user.id,
    role: input.role || "member",
  });
  return { added: true, userId: user.id };
}

/**
 * Pull current LINE group members into group_members (capped by plan).
 * Fixes the couple case: person already in the chat never got memberJoined.
 */
export async function syncLineGroupMembers(input: {
  groupId: string;
  lineGroupId: string;
}): Promise<{ added: number; skipped: number }> {
  let lineUserIds: string[] = [];
  try {
    lineUserIds = await getGroupMemberUserIds(input.lineGroupId);
  } catch (e) {
    console.error("getGroupMemberUserIds failed", e instanceof Error ? e.message : e);
    return { added: 0, skipped: 0 };
  }

  let added = 0;
  let skipped = 0;
  for (const lineUserId of lineUserIds) {
    const result = await ensureUserInGroup({
      groupId: input.groupId,
      lineUserId,
      role: "member",
    });
    if (result.added) added += 1;
    else if (result.skippedReason) skipped += 1;
  }
  return { added, skipped };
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
