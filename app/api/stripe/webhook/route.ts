import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getDb } from "@/lib/db/client";
import { lineGroups, subscriptions } from "@/lib/db/schema";
import { getStripe, stripeWebhookSecret } from "@/lib/stripe";

export const runtime = "nodejs";

function customerIdOf(sub: Stripe.Subscription): string {
  return typeof sub.customer === "string" ? sub.customer : sub.customer.id;
}

function periodEndOf(sub: Stripe.Subscription): Date | null {
  const raw = sub as Stripe.Subscription & { current_period_end?: number };
  return typeof raw.current_period_end === "number"
    ? new Date(raw.current_period_end * 1000)
    : null;
}

async function applyPro(groupId: string, sub: Stripe.Subscription) {
  const db = getDb();
  const periodEnd = periodEndOf(sub);
  await db
    .update(lineGroups)
    .set({
      plan: "pro",
      stripeSubscriptionId: sub.id,
      stripeCustomerId: customerIdOf(sub),
      planPeriodEnd: periodEnd,
    })
    .where(eq(lineGroups.id, groupId));

  await db
    .insert(subscriptions)
    .values({
      groupId,
      stripeCustomerId: customerIdOf(sub),
      stripeSubscriptionId: sub.id,
      status: sub.status,
      plan: "pro",
      currentPeriodEnd: periodEnd,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [subscriptions.groupId],
      set: {
        stripeCustomerId: customerIdOf(sub),
        stripeSubscriptionId: sub.id,
        status: sub.status,
        plan: "pro",
        currentPeriodEnd: periodEnd,
        updatedAt: new Date(),
      },
    });
}

async function applyFree(groupId: string, sub?: Stripe.Subscription | null) {
  const db = getDb();
  await db
    .update(lineGroups)
    .set({
      plan: "free",
      stripeSubscriptionId: sub?.id || null,
      planPeriodEnd: sub ? periodEndOf(sub) : null,
    })
    .where(eq(lineGroups.id, groupId));

  if (sub) {
    await db
      .insert(subscriptions)
      .values({
        groupId,
        stripeCustomerId: customerIdOf(sub),
        stripeSubscriptionId: sub.id,
        status: sub.status,
        plan: "free",
        currentPeriodEnd: periodEndOf(sub),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [subscriptions.groupId],
        set: {
          status: sub.status,
          plan: "free",
          currentPeriodEnd: periodEndOf(sub),
          updatedAt: new Date(),
        },
      });
  }
}

export async function POST(req: Request) {
  const stripe = await getStripe();
  const secret = stripeWebhookSecret();
  if (!stripe || !secret) {
    return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 503 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "missing signature" }, { status: 400 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const groupId = session.metadata?.fitkub_group_id;
      if (groupId && session.subscription) {
        const subId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription.id;
        const sub = await stripe.subscriptions.retrieve(subId);
        await applyPro(groupId, sub);
      }
    }

    if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const sub = event.data.object as Stripe.Subscription;
      const groupId = sub.metadata?.fitkub_group_id;
      if (groupId) {
        const active = ["active", "trialing"].includes(sub.status);
        if (active) await applyPro(groupId, sub);
        else await applyFree(groupId, sub);
      }
    }

    return NextResponse.json({ received: true });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "webhook handler failed" },
      { status: 500 },
    );
  }
}
