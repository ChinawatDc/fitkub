import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { foodLogs, users } from "@/lib/db/schema";
import { deleteFoodLog } from "@/lib/food/delete-log";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const q = new URL(req.url).searchParams.get("q")?.trim() || "";
  const db = getDb();
  const logs = await db.query.foodLogs.findMany({
    orderBy: [desc(foodLogs.loggedAt)],
    limit: 40,
  });

  let items = await Promise.all(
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

  if (q) {
    const lower = q.toLowerCase();
    items = items.filter(
      (i) =>
        (i.foodName || "").toLowerCase().includes(lower) ||
        (i.displayName || "").toLowerCase().includes(lower),
    );
  }

  return NextResponse.json({ items });
}

export async function DELETE(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const body = (await req.json()) as { id?: string };
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const ok = await deleteFoodLog({ foodLogId: body.id });
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
