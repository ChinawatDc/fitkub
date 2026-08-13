import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { exerciseLogs } from "@/lib/db/schema";

export async function deleteExerciseLog(input: {
  exerciseLogId: string;
  ownerUserId?: string;
  deletedByUserId?: string;
}): Promise<boolean> {
  const db = getDb();
  const row = await db.query.exerciseLogs.findFirst({
    where: and(eq(exerciseLogs.id, input.exerciseLogId), isNull(exerciseLogs.deletedAt)),
  });
  if (!row) return false;
  if (input.ownerUserId && row.userId !== input.ownerUserId) return false;

  await db
    .update(exerciseLogs)
    .set({
      deletedAt: new Date(),
      deletedByUserId: input.deletedByUserId || input.ownerUserId || null,
    })
    .where(eq(exerciseLogs.id, row.id));
  return true;
}
