import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { userProfiles, users } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const q = new URL(req.url).searchParams.get("q")?.trim().toLowerCase() || "";
  const db = getDb();
  const allUsers = await db.query.users.findMany({
    orderBy: [desc(users.createdAt)],
    limit: 100,
  });

  let items = await Promise.all(
    allUsers.map(async (u) => {
      const profile = await db.query.userProfiles.findFirst({
        where: eq(userProfiles.userId, u.id),
      });
      return {
        id: u.id,
        lineUserId: u.lineUserId,
        displayName: u.displayName,
        onboardingCompleted: profile?.onboardingCompleted ?? false,
        currentWeightKg: profile?.currentWeightKg ?? null,
        targetWeightKg: profile?.targetWeightKg ?? null,
        createdAt: u.createdAt,
      };
    }),
  );

  if (q) {
    items = items.filter(
      (u) =>
        (u.displayName || "").toLowerCase().includes(q) ||
        u.lineUserId.toLowerCase().includes(q),
    );
  }

  return NextResponse.json({ items });
}
