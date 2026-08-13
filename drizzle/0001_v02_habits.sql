ALTER TABLE "user_profiles" ADD COLUMN IF NOT EXISTS "habit_ping_enabled" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "habit_logs" ADD COLUMN IF NOT EXISTS "note" text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "habit_logs_user_type_date_uidx" ON "habit_logs" ("user_id","habit_type","logged_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "habit_logs_user_logged_idx" ON "habit_logs" ("user_id","logged_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "weekly_summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_start" date NOT NULL,
	"week_end" date NOT NULL,
	"summary_text" text NOT NULL,
	"payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "weekly_summaries" ADD CONSTRAINT "weekly_summaries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "weekly_summaries_user_week_uidx" ON "weekly_summaries" ("user_id","week_start");
