import { NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse, zodErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { exerciseLogs } from "@/lib/db/schema";
import { processExerciseImageJob } from "@/lib/exercise/process-image";
import { requireLineUser } from "@/lib/line/auth";
import { entitlementBlockReason, exerciseUploadBlockReason, listActiveGroupsForUser } from "@/lib/tenant";

export const runtime = "nodejs";
export const maxDuration = 60;

const uploadMetaSchema = z.object({
  fileName: z.string().max(255).optional(),
  contentType: z
    .string()
    .regex(/^image\/(jpeg|jpg|png|webp|gif)$/i, "ต้องเป็นไฟล์รูป")
    .optional(),
  size: z.number().int().positive().max(8 * 1024 * 1024).optional(),
});

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file required" }, { status: 400 });
    }

    const meta = uploadMetaSchema.safeParse({
      fileName: file.name || undefined,
      contentType: file.type || undefined,
      size: file.size,
    });
    if (!meta.success) return zodErrorResponse(meta.error);
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "ต้องเป็นไฟล์รูป" }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "ไฟล์ใหญ่เกิน 8MB" }, { status: 400 });
    }

    const groups = await listActiveGroupsForUser(user.id);
    if (groups.length === 0) {
      return NextResponse.json(
        { error: "ยังไม่มีกลุ่ม FitKub ที่ active — เชิญบอทเข้ากลุ่มแล้วกดยืนยันก่อน" },
        { status: 400 },
      );
    }
    const group = groups[0];
    const blocked = await entitlementBlockReason(group.groupId);
    if (blocked) {
      return NextResponse.json({ error: blocked }, { status: 403 });
    }
    const exerciseBlocked = exerciseUploadBlockReason(group);
    if (exerciseBlocked) {
      return NextResponse.json({ error: exerciseBlocked }, { status: 403 });
    }

    const db = getDb();
    const [log] = await db
      .insert(exerciseLogs)
      .values({
        userId: user.id,
        groupId: group.groupId,
        source: "liff_upload",
      })
      .returning();

    const bytes = Buffer.from(await file.arrayBuffer());
    await processExerciseImageJob({
      exerciseLogId: log.id,
      lineUserId: user.lineUserId,
      imageBytes: bytes,
      contentType: file.type || "image/jpeg",
      notifyLine: false,
    });

    return NextResponse.json({ ok: true, id: log.id });
  } catch (e) {
    return apiErrorResponse(e, "exercise-logs.upload");
  }
}
