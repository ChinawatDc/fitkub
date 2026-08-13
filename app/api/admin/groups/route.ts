import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { lineGroups } from "@/lib/db/schema";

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

  const body = (await req.json()) as { groupId?: string; plan?: string };
  if (!body.groupId || !body.plan || !["free", "pro"].includes(body.plan)) {
    return NextResponse.json({ error: "groupId and plan=free|pro required" }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(lineGroups)
    .set({ plan: body.plan })
    .where(eq(lineGroups.id, body.groupId))
    .returning();

  if (!updated) return NextResponse.json({ error: "Group not found" }, { status: 404 });
  return NextResponse.json({ ok: true, item: updated });
}
