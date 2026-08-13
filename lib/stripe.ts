import Stripe from "stripe";
import { env } from "@/lib/env";

export function getStripe(): Stripe | null {
  if (!env.stripeSecretKey) return null;
  return new Stripe(env.stripeSecretKey);
}

export function requireStripe(): Stripe {
  const stripe = getStripe();
  if (!stripe) throw new Error("Missing STRIPE_SECRET_KEY");
  return stripe;
}

export function stripePricePro() {
  return env.stripePricePro;
}

export function stripeWebhookSecret() {
  return env.stripeWebhookSecret;
}
