CREATE TABLE IF NOT EXISTS "payment_slips" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "group_id" uuid NOT NULL REFERENCES "line_groups"("id") ON DELETE cascade,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "requested_plan" text NOT NULL,
  "image_r2_key" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "admin_note" text,
  "reviewed_by_user_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "payment_slips_status_created_idx"
  ON "payment_slips" ("status", "created_at");

CREATE INDEX IF NOT EXISTS "payment_slips_group_created_idx"
  ON "payment_slips" ("group_id", "created_at");
