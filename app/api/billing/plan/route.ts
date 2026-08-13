import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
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
      });
    }
    const plan = normalizePlan(group.plan);
    const features = planFeatures(plan);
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
    });
  } catch (e) {
    return apiErrorResponse(e, "billing.plan");
  }
}
