import { NextResponse } from "next/server";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import {
  getNotificationPrefs,
  upsertNotificationPrefs,
} from "@/lib/notifications/prefs";
import { getDb } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const prefs = await getNotificationPrefs(user.id);
    return NextResponse.json({ prefs });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return lineAuthErrorResponse(e);
  }
}

export async function PUT(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const body = (await req.json()) as {
      dailyPlanEnabled?: boolean;
      habitPingEnabled?: boolean;
      weeklySummaryEnabled?: boolean;
    };
    const prefs = await upsertNotificationPrefs(user.id, body);

    if (body.habitPingEnabled != null) {
      const db = getDb();
      await db
        .update(userProfiles)
        .set({ habitPingEnabled: body.habitPingEnabled, updatedAt: new Date() })
        .where(eq(userProfiles.userId, user.id));
    }

    return NextResponse.json({ ok: true, prefs });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
