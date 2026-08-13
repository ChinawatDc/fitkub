import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { exerciseLogs } from "@/lib/db/schema";
import { deleteExerciseLog } from "@/lib/exercise/delete-log";
import { requireLineUser } from "@/lib/line/auth";
import { getPresignedGetUrl } from "@/lib/r2/client";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  activityName: z.string().trim().min(1).max(200).optional(),
  activityType: z.string().trim().min(1).max(100).optional(),
  durationMin: z.number().min(0).max(1440).nullable().optional(),
  distanceKm: z.number().min(0).max(500).nullable().optional(),
  caloriesBurned: z.number().min(0).max(10000).optional(),
});

export async function GET(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
    const { id } = await params;
    const db = getDb();
    const row = await db.query.exerciseLogs.findFirst({
      where: and(
        eq(exerciseLogs.id, id),
        eq(exerciseLogs.userId, user.id),
        isNull(exerciseLogs.deletedAt),
      ),
    });
    if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      item: {
        ...row,
        imageUrl: row.imageR2Key ? await getPresignedGetUrl(row.imageR2Key, 1800) : null,
      },
    });
  } catch (e) {
    return apiErrorResponse(e, "exercise-logs.get");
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
    const existing = await db.query.exerciseLogs.findFirst({
      where: and(
        eq(exerciseLogs.id, id),
        eq(exerciseLogs.userId, user.id),
        isNull(exerciseLogs.deletedAt),
      ),
    });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [updated] = await db
      .update(exerciseLogs)
      .set({
        activityName: body.activityName ?? existing.activityName,
        activityType: body.activityType ?? existing.activityType,
        durationMin:
          body.durationMin !== undefined
            ? body.durationMin != null
              ? String(body.durationMin)
              : null
            : existing.durationMin,
        distanceKm:
          body.distanceKm !== undefined
            ? body.distanceKm != null
              ? String(body.distanceKm)
              : null
            : existing.distanceKm,
        caloriesBurned:
          body.caloriesBurned != null
            ? String(body.caloriesBurned)
            : existing.caloriesBurned,
        isConfirmed: true,
      })
      .where(eq(exerciseLogs.id, id))
      .returning();

    return NextResponse.json({ ok: true, item: updated });
  } catch (e) {
    return apiErrorResponse(e, "exercise-logs.patch");
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
    const { id } = await params;
    const ok = await deleteExerciseLog({
      exerciseLogId: id,
      ownerUserId: user.id,
      deletedByUserId: user.id,
    });
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return apiErrorResponse(e, "exercise-logs.delete");
  }
}
