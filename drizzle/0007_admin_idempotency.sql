ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_admin" boolean DEFAULT false NOT NULL;

ALTER TABLE "food_logs" ADD COLUMN IF NOT EXISTS "line_message_id" text;
CREATE UNIQUE INDEX IF NOT EXISTS "food_logs_line_message_uidx" ON "food_logs" ("line_message_id");

ALTER TABLE "exercise_logs" ADD COLUMN IF NOT EXISTS "line_message_id" text;
CREATE UNIQUE INDEX IF NOT EXISTS "exercise_logs_line_message_uidx" ON "exercise_logs" ("line_message_id");
