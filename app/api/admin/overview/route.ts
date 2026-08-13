import { desc, eq, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { foodLogs, lineGroups, userProfiles, users } from "@/lib/db/schema";
import { bangkokDateString } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const db = getDb();
  const groups = await db.select({ status: lineGroups.status }).from(lineGroups);
  const statusCounts: Record<string, number> = {};
  for (const g of groups) {
    statusCounts[g.status] = (statusCounts[g.status] || 0) + 1;
  }

  const [userCount] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const [onboarded] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(userProfiles)
    .where(eq(userProfiles.onboardingCompleted, true));

  const today = bangkokDateString();
  const recentFood = await db.query.foodLogs.findMany({
    where: isNull(foodLogs.deletedAt),
    orderBy: [desc(foodLogs.loggedAt)],
    limit: 50,
  });
  const foodToday = recentFood.filter((f) => {
    const d = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(f.loggedAt);
    return d === today;
  }).length;

  return NextResponse.json({
    groupsTotal: groups.length,
    statusCounts,
    usersTotal: userCount?.n ?? 0,
    onboardedTotal: onboarded?.n ?? 0,
    foodToday,
    planDate: today,
  });
}
