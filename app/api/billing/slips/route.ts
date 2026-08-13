import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { paymentSlips } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { paymentSlipKey, uploadPrivateObject } from "@/lib/r2/client";
import { primaryActiveGroupForUser } from "@/lib/tenant";

export const runtime = "nodejs";
export const maxDuration = 60;

const planSchema = z.enum(["go", "plus", "pro"]);

function extFromContentType(ct: string) {
  if (ct.includes("png")) return "png";
  if (ct.includes("webp")) return "webp";
  if (ct.includes("gif")) return "gif";
  return "jpg";
}

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const group = await primaryActiveGroupForUser(user.id);
    if (!group) {
      return NextResponse.json({ items: [], group: null });
    }

    const db = getDb();
    const rows = await db.query.paymentSlips.findMany({
      where: eq(paymentSlips.groupId, group.groupId),
      orderBy: [desc(paymentSlips.createdAt)],
      limit: 20,
    });

    return NextResponse.json({
      group: { id: group.groupId, name: group.groupName, plan: group.plan },
      items: rows.map((r) => ({
        id: r.id,
        requestedPlan: r.requestedPlan,
        status: r.status,
        adminNote: r.adminNote,
        createdAt: r.createdAt,
        reviewedAt: r.reviewedAt,
      })),
    });
  } catch (e) {
    return apiErrorResponse(e, "billing.slips.list");
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const group = await primaryActiveGroupForUser(user.id);
    if (!group) {
      return NextResponse.json(
        { error: "ยังไม่มีกลุ่ม FitKub ที่ active — เชิญบอทเข้ากลุ่มแล้วกดยืนยันก่อน" },
        { status: 400 },
      );
    }

    const form = await req.formData();
    const file = form.get("file");
    const requestedPlanRaw = String(form.get("requestedPlan") || "");
    const planParsed = planSchema.safeParse(requestedPlanRaw);
    if (!planParsed.success) {
      return NextResponse.json({ error: "เลือกแผน go, plus หรือ pro" }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "ต้องแนบรูปสลิป" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "ต้องเป็นไฟล์รูป" }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "ไฟล์ใหญ่เกิน 8MB" }, { status: 400 });
    }

    const db = getDb();
    const existingPending = await db.query.paymentSlips.findFirst({
      where: and(eq(paymentSlips.groupId, group.groupId), eq(paymentSlips.status, "pending")),
    });
    if (existingPending) {
      return NextResponse.json(
        { error: "มีสลิปรอตรวจอยู่แล้ว — รอแอดมินอนุมัติก่อนส่งใหม่" },
        { status: 400 },
      );
    }

    const [row] = await db
      .insert(paymentSlips)
      .values({
        groupId: group.groupId,
        userId: user.id,
        requestedPlan: planParsed.data,
        imageR2Key: "pending",
        status: "pending",
      })
      .returning();

    const ext = extFromContentType(file.type || "image/jpeg");
    const key = paymentSlipKey(group.groupId, row.id, ext);
    const bytes = Buffer.from(await file.arrayBuffer());
    await uploadPrivateObject(key, bytes, file.type || "image/jpeg");

    const [updated] = await db
      .update(paymentSlips)
      .set({ imageR2Key: key })
      .where(eq(paymentSlips.id, row.id))
      .returning();

    return NextResponse.json({
      ok: true,
      item: {
        id: updated.id,
        requestedPlan: updated.requestedPlan,
        status: updated.status,
        createdAt: updated.createdAt,
      },
    });
  } catch (e) {
    return apiErrorResponse(e, "billing.slips.create");
  }
}
