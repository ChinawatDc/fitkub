import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

export async function upsertUserByLineId(input: {
  lineUserId: string;
  displayName?: string | null;
  pictureUrl?: string | null;
}) {
  const db = getDb();
  const existing = await db.query.users.findFirst({
    where: eq(users.lineUserId, input.lineUserId),
  });
  if (existing) {
    const [updated] = await db
      .update(users)
      .set({
        displayName: input.displayName ?? existing.displayName,
        pictureUrl: input.pictureUrl ?? existing.pictureUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id))
      .returning();
    return updated;
  }
  const [created] = await db
    .insert(users)
    .values({
      lineUserId: input.lineUserId,
      displayName: input.displayName ?? null,
      pictureUrl: input.pictureUrl ?? null,
    })
    .returning();
  return created;
}
