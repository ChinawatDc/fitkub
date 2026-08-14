import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { trackEvent } from "@/lib/analytics";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { groupReadyButtonsMessage, pushMessage } from "@/lib/line/client";
import { captureException } from "@/lib/sentry";
import { assertCanAddMember, syncLineGroupMembers, TenantError } from "@/lib/tenant";

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const body = (await req.json()) as { groupId?: string };
    if (!body.groupId) {
      return NextResponse.json({ error: "groupId required" }, { status: 400 });
    }

    const db = getDb();
    const group = await db.query.lineGroups.findFirst({
      where: eq(lineGroups.id, body.groupId),
    });
    if (!group) {
      return NextResponse.json({ error: "Group not found" }, { status: 404 });
    }
    if (group.status === "rejected" || group.status === "left") {
      return NextResponse.json({ error: "Group is no longer verifiable" }, { status: 400 });
    }
    if (
      group.status === "pending_verification" &&
      group.verificationExpiresAt &&
      group.verificationExpiresAt.getTime() < Date.now()
    ) {
      return NextResponse.json({ error: "Verification expired" }, { status: 400 });
    }

    const wasPending = group.status !== "active";

    const existingMember = await db.query.groupMembers.findFirst({
      where: and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, user.id)),
    });
    if (!existingMember) {
      await assertCanAddMember(group.id);
      await db.insert(groupMembers).values({
        groupId: group.id,
        userId: user.id,
        role: wasPending ? "owner" : "member",
      });
    }

    if (wasPending) {
      await db
        .update(lineGroups)
        .set({
          status: "active",
          verifiedAt: new Date(),
        })
        .where(eq(lineGroups.id, group.id));
    }

    // Always sync LINE roster → group_members (couple already in chat; recovery if someone re-opens join link).
    try {
      await syncLineGroupMembers({
        groupId: group.id,
        lineGroupId: group.lineGroupId,
      });
    } catch (e) {
      console.error(
        "syncLineGroupMembers after verify failed",
        e instanceof Error ? e.message : e,
      );
    }

    await trackEvent("group_verified", { userId: user.id, groupId: group.id });

    if (wasPending) {
      try {
        await pushMessage(group.lineGroupId, [groupReadyButtonsMessage(group.id)]);
      } catch (e) {
        console.error("post-verify push failed", e instanceof Error ? e.message : e);
      }
    }

    return NextResponse.json({
      ok: true,
      groupId: group.id,
      status: "active",
      plan: group.plan,
      userId: user.id,
      onboardingPath: "/liff/onboarding",
    });
  } catch (e) {
    if (e instanceof TenantError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    await captureException(e, { route: "groups.verify" });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "verify failed" },
      { status: 500 },
    );
  }
}
