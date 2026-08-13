import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { foodLogs, users } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const db = getDb();
  const logs = await db.query.foodLogs.findMany({
    orderBy: [desc(foodLogs.loggedAt)],
    limit: 20,
  });

  const items = await Promise.all(
    logs.map(async (f) => {
      const user = await db.query.users.findFirst({
        where: eq(users.id, f.userId),
      });
      return {
        id: f.id,
        foodName: f.foodName,
        calories: f.calories,
        mealType: f.mealType,
        isConfirmed: f.isConfirmed,
        loggedAt: f.loggedAt,
        displayName: user?.displayName ?? null,
        lineUserId: user?.lineUserId ?? null,
      };
    }),
  );

  return NextResponse.json({ items });
}
