import { env } from "@/lib/env";

export function assertCronAuthorized(req: Request) {
  const header = req.headers.get("authorization");
  const cronHeader = req.headers.get("x-cron-secret");
  const token =
    cronHeader ||
    (header?.startsWith("Bearer ") ? header.slice(7) : null) ||
    new URL(req.url).searchParams.get("secret");

  if (!token || token !== env.cronSecret) {
    throw new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
}
