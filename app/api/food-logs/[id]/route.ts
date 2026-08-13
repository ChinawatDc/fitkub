import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { getBearerToken, verifyLineIdToken } from "@/lib/line/auth";
import { getPresignedGetUrl } from "@/lib/r2/client";
import { upsertUserByLineId } from "@/lib/users";

async function authedUser(req: Request) {
  const token = getBearerToken(req);
  if (!token) throw new Error("Unauthorized");
  const id = await verifyLineIdToken(token);
  return upsertUserByLineId({ lineUserId: id.sub, displayName: id.name, pictureUrl: id.picture });
}

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Params) {
  try {
    const user = await authedUser(req);
    const { id } = await params;
    const db = getDb();
    const row = await db.query.foodLogs.findFirst({
      where: and(eq(foodLogs.id, id), eq(foodLogs.userId, user.id)),
    });
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      item: {
        ...row,
        imageUrl: row.imageR2Key ? await getPresignedGetUrl(row.imageR2Key, 1800) : null,
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 401 },
    );
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const user = await authedUser(req);
    const { id } = await params;
    const body = (await req.json()) as {
      foodName?: string;
      mealType?: string;
      calories?: number;
      proteinG?: number;
      carbsG?: number;
      fatG?: number;
    };

    const db = getDb();
    const existing = await db.query.foodLogs.findFirst({
      where: and(eq(foodLogs.id, id), eq(foodLogs.userId, user.id)),
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [updated] = await db
      .update(foodLogs)
      .set({
        foodName: body.foodName ?? existing.foodName,
        mealType: body.mealType ?? existing.mealType,
        calories: body.calories != null ? String(body.calories) : existing.calories,
        proteinG: body.proteinG != null ? String(body.proteinG) : existing.proteinG,
        carbsG: body.carbsG != null ? String(body.carbsG) : existing.carbsG,
        fatG: body.fatG != null ? String(body.fatG) : existing.fatG,
        isConfirmed: true,
      })
      .where(eq(foodLogs.id, id))
      .returning();

    return NextResponse.json({ ok: true, item: updated });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
