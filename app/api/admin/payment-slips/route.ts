import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertAdminFromRequest } from "@/lib/admin";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { lineGroups, paymentSlips, users } from "@/lib/db/schema";
import { getPresignedGetUrl } from "@/lib/r2/client";

export const runtime = "nodejs";

const actionSchema = z.object({
  slipId: z.string().uuid(),
  action: z.enum(["approve", "reject"]),
  plan: z.enum(["free", "go", "plus", "pro"]).optional(),
  planPeriodEnd: z.string().nullable().optional(),
  adminNote: z.string().max(500).optional(),
});

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  try {
    const statusParam = new URL(req.url).searchParams.get("status") || "pending";
    const db = getDb();
    const base = db
      .select({
        id: paymentSlips.id,
        groupId: paymentSlips.groupId,
        userId: paymentSlips.userId,
        requestedPlan: paymentSlips.requestedPlan,
        imageR2Key: paymentSlips.imageR2Key,
        status: paymentSlips.status,
        adminNote: paymentSlips.adminNote,
        createdAt: paymentSlips.createdAt,
        reviewedAt: paymentSlips.reviewedAt,
        groupName: lineGroups.groupName,
        groupPlan: lineGroups.plan,
        lineGroupId: lineGroups.lineGroupId,
        displayName: users.displayName,
        lineUserId: users.lineUserId,
      })
      .from(paymentSlips)
      .innerJoin(lineGroups, eq(paymentSlips.groupId, lineGroups.id))
      .innerJoin(users, eq(paymentSlips.userId, users.id));

    const rows =
      statusParam === "all"
        ? await base.orderBy(desc(paymentSlips.createdAt)).limit(50)
        : await base
            .where(eq(paymentSlips.status, statusParam))
            .orderBy(desc(paymentSlips.createdAt))
            .limit(50);

    const items = await Promise.all(
      rows.map(async (r) => {
        let imageUrl: string | null = null;
        if (r.imageR2Key && r.imageR2Key !== "pending") {
          try {
            imageUrl = await getPresignedGetUrl(r.imageR2Key, 3600);
          } catch {
            imageUrl = null;
          }
        }
        return {
          id: r.id,
          groupId: r.groupId,
          groupName: r.groupName,
          lineGroupId: r.lineGroupId,
          groupPlan: r.groupPlan,
          userId: r.userId,
          displayName: r.displayName,
          lineUserId: r.lineUserId,
          requestedPlan: r.requestedPlan,
          status: r.status,
          adminNote: r.adminNote,
          createdAt: r.createdAt,
          reviewedAt: r.reviewedAt,
          imageUrl,
        };
      }),
    );

    return NextResponse.json({ items });
  } catch (e) {
    return apiErrorResponse(e, "admin.payment-slips.list");
  }
}

export async function POST(req: Request) {
  let admin: { user: { id: string } };
  try {
    admin = await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  try {
    const parsed = actionSchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);

    const { slipId, action, plan, planPeriodEnd, adminNote } = parsed.data;
    if (action === "reject" && !adminNote?.trim()) {
      return NextResponse.json({ error: "ต้องระบุเหตุผลตอนปฏิเสธ" }, { status: 400 });
    }

    const db = getDb();
    const slip = await db.query.paymentSlips.findFirst({
      where: eq(paymentSlips.id, slipId),
    });
    if (!slip) {
      return NextResponse.json({ error: "Slip not found" }, { status: 404 });
    }
    if (slip.status !== "pending") {
      return NextResponse.json({ error: "สลิปนี้ตรวจไปแล้ว" }, { status: 400 });
    }

    if (action === "reject") {
      const [updated] = await db
        .update(paymentSlips)
        .set({
          status: "rejected",
          adminNote: adminNote!.trim(),
          reviewedByUserId: admin.user.id,
          reviewedAt: new Date(),
        })
        .where(and(eq(paymentSlips.id, slipId), eq(paymentSlips.status, "pending")))
        .returning();
      return NextResponse.json({ ok: true, item: updated });
    }

    const finalPlan = plan || slip.requestedPlan;
    if (!["go", "plus", "pro", "free"].includes(finalPlan)) {
      return NextResponse.json({ error: "invalid plan" }, { status: 400 });
    }

    let periodEnd: Date;
    if (planPeriodEnd === null) {
      periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    } else if (typeof planPeriodEnd === "string") {
      periodEnd = new Date(planPeriodEnd);
      if (Number.isNaN(periodEnd.getTime())) {
        return NextResponse.json({ error: "invalid planPeriodEnd" }, { status: 400 });
      }
    } else {
      periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    }

    const [updatedSlip] = await db
      .update(paymentSlips)
      .set({
        status: "approved",
        adminNote: adminNote?.trim() || null,
        reviewedByUserId: admin.user.id,
        reviewedAt: new Date(),
      })
      .where(and(eq(paymentSlips.id, slipId), eq(paymentSlips.status, "pending")))
      .returning();

    if (!updatedSlip) {
      return NextResponse.json({ error: "สลิปนี้ตรวจไปแล้ว" }, { status: 400 });
    }

    await db
      .update(lineGroups)
      .set({
        plan: finalPlan,
        planPeriodEnd: periodEnd,
      })
      .where(eq(lineGroups.id, slip.groupId));

    return NextResponse.json({
      ok: true,
      item: updatedSlip,
      plan: finalPlan,
      planPeriodEnd: periodEnd.toISOString(),
    });
  } catch (e) {
    return apiErrorResponse(e, "admin.payment-slips.action");
  }
}
