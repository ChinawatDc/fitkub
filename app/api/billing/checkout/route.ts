import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { groupMembers, lineGroups } from "@/lib/db/schema";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { requireStripe, stripePricePro } from "@/lib/stripe";
import { getAppBaseUrl } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const priceId = stripePricePro();
    if (!priceId || !process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: "Stripe ยังไม่ได้ตั้งค่า (STRIPE_SECRET_KEY / STRIPE_PRICE_PRO)" },
        { status: 503 },
      );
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

    if (!group) {
      return NextResponse.json({ error: "ไม่พบกลุ่ม" }, { status: 404 });
    }

    const member = await db.query.groupMembers.findFirst({
      where: and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, user.id)),
    });
    if (!member) {
      return NextResponse.json({ error: "ไม่ใช่สมาชิกกลุ่ม" }, { status: 403 });
    }

    const stripe = requireStripe();
    let customerId = group.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        metadata: { fitkubGroupId: group.id, lineUserId: user.lineUserId },
        name: group.groupName || "FitKub group",
      });
      customerId = customer.id;
      await db
        .update(lineGroups)
        .set({ stripeCustomerId: customerId })
        .where(eq(lineGroups.id, group.id));
    }

    const base = getAppBaseUrl();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${base}/liff/billing?success=1`,
      cancel_url: `${base}/liff/billing?canceled=1`,
      metadata: { fitkub_group_id: group.id },
      subscription_data: { metadata: { fitkub_group_id: group.id } },
    });

    return NextResponse.json({ ok: true, url: session.url });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "checkout failed" },
      { status: 400 },
    );
  }
}
