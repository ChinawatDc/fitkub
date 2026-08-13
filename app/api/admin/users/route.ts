import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { userProfiles, users } from "@/lib/db/schema";

export const runtime = "nodejs";

const patchSchema = z.object({
  userId: z.string().uuid(),
  isAdmin: z.boolean(),
});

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
        isAdmin: u.isAdmin,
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

export async function PATCH(req: Request) {
  let adminUser: { user: { id: string } };
  try {
    adminUser = await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body", details: parsed.error.flatten() }, { status: 400 });
  }

  const { userId, isAdmin } = parsed.data;
  if (!isAdmin && userId === adminUser.user.id) {
    return NextResponse.json({ error: "Cannot remove your own admin flag" }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({ isAdmin, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({ id: users.id, isAdmin: users.isAdmin, lineUserId: users.lineUserId });

  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, user: updated });
}
