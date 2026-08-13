import { desc, eq, isNotNull, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { foodLogs, users } from "@/lib/db/schema";
import { deleteFoodLog, purgeFoodLog, restoreFoodLog } from "@/lib/food/delete-log";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() || "";
  const trash = url.searchParams.get("trash") === "1";
  const db = getDb();
  const logs = await db.query.foodLogs.findMany({
    where: trash ? isNotNull(foodLogs.deletedAt) : isNull(foodLogs.deletedAt),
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
        deletedAt: f.deletedAt,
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

  return NextResponse.json({ items, trash });
}

export async function DELETE(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const body = (await req.json()) as { id?: string; purge?: boolean };
  if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });

  if (body.purge) {
    const ok = await purgeFoodLog(body.id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true, purged: true });
  }

  const ok = await deleteFoodLog({ foodLogId: body.id });
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const body = (await req.json()) as { id?: string; action?: "restore" };
  if (!body.id || body.action !== "restore") {
    return NextResponse.json({ error: "id + action=restore required" }, { status: 400 });
  }
  const ok = await restoreFoodLog(body.id);
  if (!ok) return NextResponse.json({ error: "Not found or not deleted" }, { status: 404 });
  return NextResponse.json({ ok: true, restored: true });
}
