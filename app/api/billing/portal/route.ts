import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { requireStripe } from "@/lib/stripe";
import { getAppBaseUrl } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({ error: "Stripe ยังไม่ได้ตั้งค่า" }, { status: 503 });
    }

    const body = (await req.json()) as { groupId?: string };
    const db = getDb();
    let group =
      body.groupId != null
        ? await db.query.lineGroups.findFirst({ where: eq(lineGroups.id, body.groupId) })
        : null;
    if (!group) {
      const membership = await db.query.groupMembers.findFirst({
        where: eq(groupMembers.userId, user.id),
      });
      if (membership) {
        group = await db.query.lineGroups.findFirst({
          where: eq(lineGroups.id, membership.groupId),
        });
      }
    }
    if (!group?.stripeCustomerId) {
      return NextResponse.json({ error: "ยังไม่มี Stripe customer" }, { status: 400 });
    }

    const member = await db.query.groupMembers.findFirst({
      where: and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, user.id)),
    });
    if (!member) {
      return NextResponse.json({ error: "ไม่ใช่สมาชิกกลุ่ม" }, { status: 403 });
    }

    const stripe = requireStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: group.stripeCustomerId,
      return_url: `${getAppBaseUrl()}/liff/billing`,
    });
    return NextResponse.json({ ok: true, url: session.url });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "portal failed" },
      { status: 400 },
    );
  }
}
