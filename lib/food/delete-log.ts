import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { deletePrivateObject } from "@/lib/r2/client";

/** Soft-delete food log; optionally scoped to owner. Returns false if not found. */
export async function deleteFoodLog(input: {
  foodLogId: string;
  ownerUserId?: string;
  deletedByUserId?: string;
}): Promise<boolean> {
  const db = getDb();
  const row = await db.query.foodLogs.findFirst({
    where: and(eq(foodLogs.id, input.foodLogId), isNull(foodLogs.deletedAt)),
  });
  if (!row) return false;
  if (input.ownerUserId && row.userId !== input.ownerUserId) return false;

  await db
    .update(foodLogs)
    .set({
      deletedAt: new Date(),
      deletedByUserId: input.deletedByUserId || input.ownerUserId || null,
    })
    .where(eq(foodLogs.id, row.id));
  return true;
}

export async function restoreFoodLog(foodLogId: string): Promise<boolean> {
  const db = getDb();
  const row = await db.query.foodLogs.findFirst({
    where: eq(foodLogs.id, foodLogId),
  });
  if (!row || !row.deletedAt) return false;
  await db
    .update(foodLogs)
    .set({ deletedAt: null, deletedByUserId: null })
    .where(eq(foodLogs.id, foodLogId));
  return true;
}

/** Hard-delete including R2 object (admin purge). */
export async function purgeFoodLog(foodLogId: string): Promise<boolean> {
  const db = getDb();
  const row = await db.query.foodLogs.findFirst({
    where: eq(foodLogs.id, foodLogId),
  });
  if (!row) return false;
  if (row.imageR2Key) {
    try {
      await deletePrivateObject(row.imageR2Key);
    } catch (e) {
      console.error("R2 delete failed", e instanceof Error ? e.message : e);
    }
  }
  await db.delete(foodLogs).where(eq(foodLogs.id, row.id));
  return true;
}
