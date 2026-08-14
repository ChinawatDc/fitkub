import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertAdminFromRequest } from "@/lib/admin";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { groupMembers, users } from "@/lib/db/schema";
import { assertCanAddMember, TenantError } from "@/lib/tenant";

export const runtime = "nodejs";

const bodySchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["owner", "member"]).optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  try {
    const { id: groupId } = await ctx.params;
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const db = getDb();
    const user = await db.query.users.findFirst({
      where: eq(users.id, parsed.data.userId),
    });
    if (!user) return NextResponse.json({ error: "ไม่พบผู้ใช้" }, { status: 404 });

    const existing = await db.query.groupMembers.findFirst({
      where: and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, user.id)),
    });
    if (existing) {
      return NextResponse.json({ error: "คนนี้อยู่ในกลุ่มแล้ว" }, { status: 400 });
    }

    await assertCanAddMember(groupId);
    await db.insert(groupMembers).values({
      groupId,
      userId: user.id,
      role: parsed.data.role || "member",
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof TenantError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    return apiErrorResponse(e, "admin.groups.members.add");
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  try {
    const { id: groupId } = await ctx.params;
    const parsed = bodySchema.pick({ userId: true }).safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const db = getDb();
    const deleted = await db
      .delete(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, parsed.data.userId)))
      .returning({ id: groupMembers.id });

    if (!deleted.length) {
      return NextResponse.json({ error: "ไม่พบสมาชิกในกลุ่มนี้" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return apiErrorResponse(e, "admin.groups.members.remove");
  }
}
