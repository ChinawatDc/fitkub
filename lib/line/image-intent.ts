import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { userImageIntents } from "@/lib/db/schema";

const INTENT_TTL_MS = 15 * 60 * 1000;

export async function setImageIntent(userId: string, intent: "exercise") {
  const db = getDb();
  const expiresAt = new Date(Date.now() + INTENT_TTL_MS);
  await db
    .insert(userImageIntents)
    .values({ userId, intent, expiresAt })
    .onConflictDoUpdate({
      target: userImageIntents.userId,
      set: { intent, expiresAt, createdAt: new Date() },
    });
}

export async function consumeImageIntent(
  userId: string,
): Promise<"exercise" | null> {
  const db = getDb();
  const row = await db.query.userImageIntents.findFirst({
    where: eq(userImageIntents.userId, userId),
  });
  if (!row) return null;
  await db.delete(userImageIntents).where(eq(userImageIntents.userId, userId));
  if (row.expiresAt.getTime() < Date.now()) return null;
  if (row.intent === "exercise") return "exercise";
  return null;
}
