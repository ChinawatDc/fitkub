import type Stripe from "stripe";
import { env } from "@/lib/env";

let cached: Stripe | null | undefined;

export async function getStripe(): Promise<Stripe | null> {
  if (!env.stripeSecretKey) return null;
  if (cached !== undefined) return cached;
  const { default: StripeCtor } = await import("stripe");
  cached = new StripeCtor(env.stripeSecretKey);
  return cached;
}

export async function requireStripe(): Promise<Stripe> {
  const stripe = await getStripe();
  if (!stripe) throw new Error("Missing STRIPE_SECRET_KEY");
  return stripe;
}

export function stripePricePro() {
  return env.stripePricePro;
}

export function stripeWebhookSecret() {
  return env.stripeWebhookSecret;
}
