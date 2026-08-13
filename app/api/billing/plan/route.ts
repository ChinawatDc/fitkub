import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { paymentSlips } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import {
  PLAN_FEATURES,
  canExportPdf,
  canUseAiMenu,
  canUseExerciseUpload,
  normalizePlan,
  planFeatures,
  primaryActiveGroupForUser,
  trialEndsAt,
} from "@/lib/tenant";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const group = await primaryActiveGroupForUser(user.id);
    if (!group) {
      return NextResponse.json({
        group: null,
        plan: "free",
        features: planFeatures("free"),
        catalog: PLAN_FEATURES,
        trialEndsAt: null,
        can: { pdf: false, exerciseUpload: false, aiMenu: false },
        pendingSlip: null,
        latestSlip: null,
      });
    }
    const plan = normalizePlan(group.plan);
    const features = planFeatures(plan);

    const db = getDb();
    const pending = await db.query.paymentSlips.findFirst({
      where: and(eq(paymentSlips.groupId, group.groupId), eq(paymentSlips.status, "pending")),
      orderBy: [desc(paymentSlips.createdAt)],
    });
    const latest = await db.query.paymentSlips.findFirst({
      where: eq(paymentSlips.groupId, group.groupId),
      orderBy: [desc(paymentSlips.createdAt)],
    });

    const mapSlip = (r: typeof pending) =>
      r
        ? {
            id: r.id,
            requestedPlan: r.requestedPlan,
            status: r.status,
            adminNote: r.adminNote,
            createdAt: r.createdAt,
            reviewedAt: r.reviewedAt,
          }
        : null;

    return NextResponse.json({
      group: {
        id: group.groupId,
        name: group.groupName,
        plan,
        planPeriodEnd: group.planPeriodEnd,
      },
      plan,
      features,
      catalog: PLAN_FEATURES,
      trialEndsAt: trialEndsAt(group).toISOString(),
      can: {
        pdf: canExportPdf(group),
        exerciseUpload: canUseExerciseUpload(group),
        aiMenu: canUseAiMenu(group),
      },
      pendingSlip: mapSlip(pending),
      latestSlip: mapSlip(latest),
    });
  } catch (e) {
    return apiErrorResponse(e, "billing.plan");
  }
}
