import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { apiErrorResponse } from "@/lib/api/http";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { requireLineUser } from "@/lib/line/auth";
import { getPresignedGetUrl } from "@/lib/r2/client";

export async function GET(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const url = new URL(req.url);
    const days = Number(url.searchParams.get("days") || "14");
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const db = getDb();
    const rows = await db
      .select({
        id: foodLogs.id,
        userId: foodLogs.userId,
        groupId: foodLogs.groupId,
        source: foodLogs.source,
        imageR2Key: foodLogs.imageR2Key,
        mealType: foodLogs.mealType,
        foodName: foodLogs.foodName,
        calories: foodLogs.calories,
        proteinG: foodLogs.proteinG,
        carbsG: foodLogs.carbsG,
        fatG: foodLogs.fatG,
        lineMessageId: foodLogs.lineMessageId,
        isConfirmed: foodLogs.isConfirmed,
        loggedAt: foodLogs.loggedAt,
        createdAt: foodLogs.createdAt,
        deletedAt: foodLogs.deletedAt,
      })
      .from(foodLogs)
      .where(
        and(
          eq(foodLogs.userId, user.id),
          gte(foodLogs.loggedAt, since),
          isNull(foodLogs.deletedAt),
        ),
      )
      .orderBy(desc(foodLogs.loggedAt))
      .limit(100);

    const withUrls = await Promise.all(
      rows.map(async (r) => ({
        ...r,
        imageUrl: r.imageR2Key ? await getPresignedGetUrl(r.imageR2Key, 1800) : null,
      })),
    );

    return NextResponse.json({ items: withUrls });
  } catch (e) {
    return apiErrorResponse(e, "food-logs.list");
  }
}
