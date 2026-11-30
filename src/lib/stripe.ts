import Stripe from "stripe";

export const stripeEnabled = Boolean(
  process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== "sk_test_placeholder",
);

export const stripe = stripeEnabled
  ? new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-02-24.acacia",
    })
  : null;

/** Platform fee: 5% of pledge, minimum $0.50 */
export function applicationFeeCents(amountCents: number): number {
  const pct = Math.round(amountCents * 0.05);
  return Math.max(50, pct);
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}