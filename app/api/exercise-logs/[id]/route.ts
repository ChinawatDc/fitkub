import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { exerciseLogs } from "@/lib/db/schema";
import { deleteExerciseLog } from "@/lib/exercise/delete-log";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { getPresignedGetUrl } from "@/lib/r2/client";

type Params = { params: Promise<{ id: string }> };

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
    return lineAuthErrorResponse(e);
  }
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    const { user } = await requireLineUser(req);
    const { id } = await params;
    const body = (await req.json()) as {
      activityName?: string;
      activityType?: string;
      durationMin?: number | null;
      distanceKm?: number | null;
      caloriesBurned?: number;
    };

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
    const ok = await deleteExerciseLog({
      exerciseLogId: id,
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
