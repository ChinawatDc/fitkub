import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { deleteFoodLog } from "@/lib/food/delete-log";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { getPresignedGetUrl } from "@/lib/r2/client";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
    const { id } = await params;
    const db = getDb();
    const row = await db.query.foodLogs.findFirst({
      where: and(eq(foodLogs.id, id), eq(foodLogs.userId, user.id), isNull(foodLogs.deletedAt)),
    });
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      item: {
        ...row,
        imageUrl: row.imageR2Key ? await getPresignedGetUrl(row.imageR2Key, 1800) : null,
      },
    });
  } catch (e) {
    return lineAuthErrorResponse(e);
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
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
      where: and(eq(foodLogs.id, id), eq(foodLogs.userId, user.id), isNull(foodLogs.deletedAt)),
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
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
    const { id } = await params;
    const ok = await deleteFoodLog({
      foodLogId: id,
      ownerUserId: user.id,
      deletedByUserId: user.id,
    });
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
