import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { exerciseLogs } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { getPresignedGetUrl } from "@/lib/r2/client";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const url = new URL(req.url);
    const days = Number(url.searchParams.get("days") || "14");
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const db = getDb();
    const rows = await db.query.exerciseLogs.findMany({
      where: and(
        eq(exerciseLogs.userId, user.id),
        gte(exerciseLogs.loggedAt, since),
        isNull(exerciseLogs.deletedAt),
      ),
      orderBy: [desc(exerciseLogs.loggedAt)],
      limit: 100,
    });

    const withUrls = await Promise.all(
      rows.map(async (r) => ({
        ...r,
        imageUrl: r.imageR2Key ? await getPresignedGetUrl(r.imageR2Key, 1800) : null,
      })),
    );

    return NextResponse.json({ items: withUrls });
  } catch (e) {
    return apiErrorResponse(e, "exercise-logs.list");
  }
}
