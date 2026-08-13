import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { foodLogs } from "@/lib/db/schema";
import { deletePrivateObject } from "@/lib/r2/client";

/** Hard-delete food log; optionally scoped to owner. Returns false if not found. */
export async function deleteFoodLog(input: {
  foodLogId: string;
  ownerUserId?: string;
}): Promise<boolean> {
  const db = getDb();
  const row = await db.query.foodLogs.findFirst({
    where: eq(foodLogs.id, input.foodLogId),
  });
  if (!row) return false;
  if (input.ownerUserId && row.userId !== input.ownerUserId) return false;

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
