import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { weightLogs } from "@/lib/db/schema";
import { getBearerToken, verifyLineIdToken } from "@/lib/line/auth";
import { upsertWeight } from "@/lib/nutrition/plans";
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
    const db = getDb();
    const items = await db.query.weightLogs.findMany({
      where: eq(weightLogs.userId, user.id),
      orderBy: [desc(weightLogs.loggedAt)],
      limit: 60,
    });
    return NextResponse.json({ items });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 401 },
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await authedUser(req);
    const body = (await req.json()) as { weightKg?: number };
    if (body.weightKg == null || Number.isNaN(Number(body.weightKg))) {
      return NextResponse.json({ error: "weightKg required" }, { status: 400 });
    }
    await upsertWeight(user.id, Number(body.weightKg));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 400 },
    );
  }
}
