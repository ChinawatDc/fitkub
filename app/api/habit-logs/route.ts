import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { habitLogs } from "@/lib/db/schema";
import { upsertHabitLog } from "@/lib/habits";
import { requireLineUser } from "@/lib/line/auth";

const postSchema = z.object({
  habitType: z.enum(["water", "sleep", "workout"]),
  value: z.number().min(0).max(1000),
  note: z.string().trim().max(500).optional(),
});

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
    return apiErrorResponse(e, "habit-logs.get");
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const parsed = postSchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const body = parsed.data;
    const result = await upsertHabitLog({
      userId: user.id,
      habitType: body.habitType,
      value: body.value,
      note: body.note,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return apiErrorResponse(e, "habit-logs.post");
  }
}
