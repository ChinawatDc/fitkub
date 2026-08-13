import { NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { requireLineUser } from "@/lib/line/auth";
import {
  getNotificationPrefs,
  upsertNotificationPrefs,
} from "@/lib/notifications/prefs";

const putSchema = z.object({
  dailyPlanEnabled: z.boolean().optional(),
  habitPingEnabled: z.boolean().optional(),
  weeklySummaryEnabled: z.boolean().optional(),
});

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const prefs = await getNotificationPrefs(user.id);
    return NextResponse.json({ prefs });
  } catch (e) {
    return apiErrorResponse(e, "notification-prefs.get");
  }
}

export async function PUT(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const parsed = putSchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const prefs = await upsertNotificationPrefs(user.id, parsed.data);
    return NextResponse.json({ ok: true, prefs });
  } catch (e) {
    return apiErrorResponse(e, "notification-prefs.put");
  }
}
