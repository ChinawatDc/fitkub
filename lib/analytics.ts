import { getDb } from "@/lib/db/client";
import { analyticsEvents } from "@/lib/db/schema";

/** Privacy-friendly product event (name only — no food/medical payload). */
export async function trackEvent(
  name: string,
  opts?: { userId?: string | null; groupId?: string | null },
) {
  try {
    const db = getDb();
    await db.insert(analyticsEvents).values({
      name,
      userId: opts?.userId ?? null,
      groupId: opts?.groupId ?? null,
    });
  } catch (e) {
    console.error("trackEvent failed", name, e instanceof Error ? e.message : e);
  }
}
