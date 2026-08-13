import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { habitLogs } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { upsertHabitLog, type HabitType } from "@/lib/habits";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const days = Math.min(60, Number(new URL(req.url).searchParams.get("days") || 14));
    const db = getDb();
    const items = await db
      .select()
      .from(habitLogs)
      .where(eq(habitLogs.userId, user.id))
      .orderBy(desc(habitLogs.loggedAt))
      .limit(days * 3);

    return NextResponse.json({ items });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return lineAuthErrorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const body = (await req.json()) as {
      habitType?: HabitType;
      value?: number;
      note?: string;
    };
    if (!body.habitType || body.value == null || !["water", "sleep", "workout"].includes(body.habitType)) {
      return NextResponse.json({ error: "habitType and value required" }, { status: 400 });
    }
    const result = await upsertHabitLog({
      userId: user.id,
      habitType: body.habitType,
      value: Number(body.value),
      note: body.note,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
