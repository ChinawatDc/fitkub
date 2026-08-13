import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import {
  getBearerToken,
  LineAuthError,
  lineAuthErrorResponse,
  verifyLineIdToken,
} from "@/lib/line/auth";
import { upsertUserByLineId } from "@/lib/users";

export async function isAdminUserId(userId: string): Promise<boolean> {
  const db = getDb();
  const row = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { isAdmin: true },
  });
  return Boolean(row?.isAdmin);
}

export async function assertAdminFromRequest(req: Request) {
  const token = getBearerToken(req);
  if (!token) {
    throw new Response(JSON.stringify({ error: "Unauthorized", code: "UNAUTHORIZED" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  try {
    const id = await verifyLineIdToken(token);
    const user = await upsertUserByLineId({
      lineUserId: id.sub,
      displayName: id.name,
      pictureUrl: id.picture,
    });
    if (!user.isAdmin) {
      throw new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }
    return { line: id, user };
  } catch (e) {
    if (e instanceof Response) throw e;
    if (e instanceof LineAuthError) {
      throw new Response(JSON.stringify({ error: e.message, code: e.code }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    const res = lineAuthErrorResponse(e);
    throw new Response(await res.text(), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}
