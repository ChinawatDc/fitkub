-- Soft-delete food logs + daily plan AI raw + Stripe fields + subscriptions
ALTER TABLE "food_logs" ADD COLUMN IF NOT EXISTS "deleted_at" timestamp with time zone;
ALTER TABLE "food_logs" ADD COLUMN IF NOT EXISTS "deleted_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS "food_logs_deleted_at_idx" ON "food_logs" ("deleted_at");

ALTER TABLE "daily_plans" ADD COLUMN IF NOT EXISTS "ai_raw_response" jsonb;

ALTER TABLE "line_groups" ADD COLUMN IF NOT EXISTS "stripe_customer_id" text;
ALTER TABLE "line_groups" ADD COLUMN IF NOT EXISTS "stripe_subscription_id" text;
ALTER TABLE "line_groups" ADD COLUMN IF NOT EXISTS "plan_period_end" timestamp with time zone;

CREATE TABLE IF NOT EXISTS "subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "group_id" uuid NOT NULL REFERENCES "line_groups"("id") ON DELETE CASCADE,
  "stripe_customer_id" text,
  "stripe_subscription_id" text UNIQUE,
  "status" text NOT NULL DEFAULT 'inactive',
  "plan" text NOT NULL DEFAULT 'free',
  "current_period_end" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_group_uidx" ON "subscriptions" ("group_id");
