-- Exercise logs from vision + short-lived image intents for DM classification
CREATE TABLE IF NOT EXISTS "exercise_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "group_id" uuid REFERENCES "line_groups"("id"),
  "source" text NOT NULL DEFAULT 'line_image_dm',
  "image_r2_key" text,
  "activity_type" text,
  "activity_name" text,
  "duration_min" numeric(7, 2),
  "distance_km" numeric(7, 2),
  "calories_burned" numeric(7, 2),
  "ai_raw_response" jsonb,
  "is_confirmed" boolean NOT NULL DEFAULT false,
  "logged_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "deleted_at" timestamp with time zone,
  "deleted_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS "exercise_logs_user_logged_idx" ON "exercise_logs" ("user_id", "logged_at");

CREATE TABLE IF NOT EXISTS "user_image_intents" (
  "user_id" uuid PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "intent" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
