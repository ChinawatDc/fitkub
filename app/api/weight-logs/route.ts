import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { weightLogs } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { upsertWeight } from "@/lib/nutrition/plans";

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
    return lineAuthErrorResponse(e);
  }
}

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const body = (await req.json()) as { weightKg?: number };
    if (body.weightKg == null || Number.isNaN(Number(body.weightKg))) {
      return NextResponse.json({ error: "weightKg required" }, { status: 400 });
    }
    await upsertWeight(user.id, Number(body.weightKg));
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
