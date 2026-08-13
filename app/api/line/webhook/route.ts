import { NextResponse } from "next/server";
import { verifyLineSignature } from "@/lib/line/client";
import { handleLineEvents } from "@/lib/line/webhook-handlers";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`webhook:${ip}`, 120, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await req.text();
  const signature = req.headers.get("x-line-signature");
  if (!verifyLineSignature(body, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = JSON.parse(body) as { events?: unknown[] };
  const events = (payload.events || []) as Parameters<typeof handleLineEvents>[0];
  console.info("line.webhook", {
    eventCount: events.length,
    types: events.map((e) => ({
      type: (e as { type?: string }).type,
      messageType: (e as { message?: { type?: string } }).message?.type ?? null,
    })),
  });
  await handleLineEvents(events);

  return NextResponse.json({ ok: true });
}
