import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { weightLogs } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { upsertWeight } from "@/lib/nutrition/plans";

const postSchema = z.object({
  weightKg: z.number().min(20).max(300),
});

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const db = getDb();
    const items = await db.query.weightLogs.findMany({
      where: eq(weightLogs.userId, user.id),
      orderBy: [desc(weightLogs.createdAt)],
      limit: 60,
    });
    return NextResponse.json({ items });
  } catch (e) {
    return apiErrorResponse(e, "weight-logs.get");
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const parsed = postSchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);
    await upsertWeight(user.id, parsed.data.weightKg);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return apiErrorResponse(e, "weight-logs.post");
  }
}
