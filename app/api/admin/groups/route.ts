import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { assertAdminFromRequest } from "@/lib/admin";
import { getDb } from "@/lib/db/client";
import { lineGroups } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    await assertAdminFromRequest(req);
  } catch (r) {
    if (r instanceof Response) return r;
    throw r;
  }

  const db = getDb();
  const items = await db.query.lineGroups.findMany({
    orderBy: [desc(lineGroups.createdAt)],
    limit: 50,
  });

  return NextResponse.json({
    items: items.map((g) => ({
      id: g.id,
      lineGroupId: g.lineGroupId,
      groupName: g.groupName,
      status: g.status,
      verifiedAt: g.verifiedAt,
      verificationExpiresAt: g.verificationExpiresAt,
      createdAt: g.createdAt,
    })),
  });
}
