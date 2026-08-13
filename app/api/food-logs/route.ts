import { and, desc, eq, gte } from "drizzle-orm";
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

export async function GET(req: Request) {
  try {
    const user = await authedUser(req);
    const url = new URL(req.url);
    const days = Number(url.searchParams.get("days") || "14");
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const db = getDb();
    const rows = await db.query.foodLogs.findMany({
      where: and(eq(foodLogs.userId, user.id), gte(foodLogs.loggedAt, since)),
      orderBy: [desc(foodLogs.loggedAt)],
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
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 401 },
    );
  }
}
