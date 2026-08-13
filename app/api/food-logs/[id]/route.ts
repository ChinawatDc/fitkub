import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { deleteFoodLog } from "@/lib/food/delete-log";
import { requireLineUser } from "@/lib/line/auth";
import { getPresignedGetUrl } from "@/lib/r2/client";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  foodName: z.string().trim().min(1).max(200).optional(),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional(),
  calories: z.number().min(0).max(10000).optional(),
  proteinG: z.number().min(0).max(1000).optional(),
  carbsG: z.number().min(0).max(1000).optional(),
  fatG: z.number().min(0).max(1000).optional(),
});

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
    return apiErrorResponse(e, "food-logs.get");
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
    const { id } = await params;
    const parsed = patchSchema.safeParse(await req.json());
    if (!parsed.success) return zodErrorResponse(parsed.error);
    const body = parsed.data;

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
    return apiErrorResponse(e, "food-logs.patch");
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
    return apiErrorResponse(e, "food-logs.delete");
  }
}
