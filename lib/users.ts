import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";

const USER_CACHE_TTL_MS = 30_000;

type CachedUser = typeof users.$inferSelect;

const userCache = new Map<string, { user: CachedUser; expiresAt: number }>();

function cacheGet(lineUserId: string): CachedUser | null {
  const hit = userCache.get(lineUserId);
  if (!hit) return null;
  if (hit.expiresAt < Date.now()) {
    userCache.delete(lineUserId);
    return null;
  }
  return hit.user;
}

function cacheSet(user: CachedUser) {
  userCache.set(user.lineUserId, { user, expiresAt: Date.now() + USER_CACHE_TTL_MS });
}

function profileUnchanged(
  existing: CachedUser,
  input: { displayName?: string | null; pictureUrl?: string | null },
) {
  const nextName = input.displayName ?? existing.displayName;
  const nextPic = input.pictureUrl ?? existing.pictureUrl;
  return nextName === existing.displayName && nextPic === existing.pictureUrl;
}

export async function upsertUserByLineId(input: {
  lineUserId: string;
  displayName?: string | null;
  pictureUrl?: string | null;
}) {
  const cached = cacheGet(input.lineUserId);
  if (cached && profileUnchanged(cached, input)) {
    return cached;
  }

  const db = getDb();
  const existing = await db.query.users.findFirst({
    where: eq(users.lineUserId, input.lineUserId),
  });
  if (existing) {
    if (profileUnchanged(existing, input)) {
      cacheSet(existing);
      return existing;
    }
    const [updated] = await db
      .update(users)
      .set({
        displayName: input.displayName ?? existing.displayName,
        pictureUrl: input.pictureUrl ?? existing.pictureUrl,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existing.id))
      .returning();
    cacheSet(updated);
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
  cacheSet(created);
  return created;
}
