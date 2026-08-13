import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { lineGroups } from "@/lib/db/schema";
import { leaveGroup } from "@/lib/line/client";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const db = getDb();
  const items = await db.query.lineGroups.findMany({
    orderBy: [desc(lineGroups.createdAt)],
    limit: 50,
  });

  return NextResponse.json({
    items: items.map((g) => ({
      id: g.id,
      lineGroupId: g.lineGroupId,
      groupName: g.groupName,
      status: g.status,
      plan: g.plan,
      planPeriodEnd: g.planPeriodEnd,
      verifiedAt: g.verifiedAt,
      verificationExpiresAt: g.verificationExpiresAt,
      createdAt: g.createdAt,
    })),
  });
}

export async function PATCH(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const body = (await req.json()) as {
    groupId?: string;
    plan?: string;
    planPeriodEnd?: string | null;
  };
  if (!body.groupId || !body.plan || !["free", "go", "plus", "pro"].includes(body.plan)) {
    return NextResponse.json(
      { error: "groupId and plan=free|go|plus|pro required" },
      { status: 400 },
    );
  }

  let periodEnd: Date | null | undefined = undefined;
  if (body.planPeriodEnd === null) periodEnd = null;
  else if (typeof body.planPeriodEnd === "string" && body.planPeriodEnd) {
    const d = new Date(body.planPeriodEnd);
    if (Number.isNaN(d.getTime())) {
      return NextResponse.json({ error: "invalid planPeriodEnd" }, { status: 400 });
    }
    periodEnd = d;
  }

  const db = getDb();
  const [updated] = await db
    .update(lineGroups)
    .set({
      plan: body.plan,
      ...(periodEnd !== undefined ? { planPeriodEnd: periodEnd } : {}),
    })
    .where(eq(lineGroups.id, body.groupId))
    .returning();

  if (!updated) return NextResponse.json({ error: "Group not found" }, { status: 404 });
  return NextResponse.json({ ok: true, item: updated });
}

export async function POST(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const body = (await req.json()) as {
    groupId?: string;
    action?: "leave" | "reject";
  };
  if (!body.groupId || !body.action || !["leave", "reject"].includes(body.action)) {
    return NextResponse.json(
      { error: "groupId and action=leave|reject required" },
      { status: 400 },
    );
  }

  const db = getDb();
  const group = await db.query.lineGroups.findFirst({
    where: eq(lineGroups.id, body.groupId),
  });
  if (!group) return NextResponse.json({ error: "Group not found" }, { status: 404 });

  if (body.action === "leave") {
    try {
      await leaveGroup(group.lineGroupId);
    } catch (e) {
      console.error("admin leaveGroup failed", e instanceof Error ? e.message : e);
    }
    await db
      .update(lineGroups)
      .set({ status: "left" })
      .where(eq(lineGroups.id, group.id));
    return NextResponse.json({ ok: true, status: "left" });
  }

  try {
    await leaveGroup(group.lineGroupId);
  } catch {
    /* may already be out */
  }
  await db
    .update(lineGroups)
    .set({ status: "rejected" })
    .where(eq(lineGroups.id, group.id));
  return NextResponse.json({ ok: true, status: "rejected" });
}
