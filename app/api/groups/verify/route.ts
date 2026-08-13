import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups } from "@/lib/db/schema";
import { getBearerToken, verifyLineIdToken } from "@/lib/line/auth";
import { groupReadyButtonsMessage, pushMessage } from "@/lib/line/client";
import { upsertUserByLineId } from "@/lib/users";

export async function POST(req: Request) {
  try {
    const token = getBearerToken(req);
    if (!token) {
      return NextResponse.json({ error: "Missing Authorization" }, { status: 401 });
    }
    const id = await verifyLineIdToken(token);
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

    const user = await upsertUserByLineId({
      lineUserId: id.sub,
      displayName: id.name,
      pictureUrl: id.picture,
    });

    const wasPending = group.status !== "active";

    await db
      .update(lineGroups)
      .set({
        status: "active",
        verifiedAt: new Date(),
      })
      .where(eq(lineGroups.id, group.id));

    const existingMember = await db.query.groupMembers.findFirst({
      where: and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, user.id)),
    });
    if (!existingMember) {
      await db.insert(groupMembers).values({
        groupId: group.id,
        userId: user.id,
        role: "owner",
      });
    }

    if (wasPending) {
      try {
        await pushMessage(group.lineGroupId, [groupReadyButtonsMessage()]);
      } catch (e) {
        console.error("post-verify push failed", e instanceof Error ? e.message : e);
      }
    }

    return NextResponse.json({
      ok: true,
      groupId: group.id,
      status: "active",
      userId: user.id,
      onboardingPath: "/liff/onboarding",
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "verify failed" },
      { status: 401 },
    );
  }
}
