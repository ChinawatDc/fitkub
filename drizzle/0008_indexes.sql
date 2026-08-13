-- Speeds cron / admin filters that scan onboarded users
CREATE INDEX IF NOT EXISTS "user_profiles_onboarding_completed_idx"
  ON "user_profiles" ("onboarding_completed");

-- Speeds verify-expiry: pending groups past verification_expires_at
CREATE INDEX IF NOT EXISTS "line_groups_status_verification_expires_at_idx"
  ON "line_groups" ("status", "verification_expires_at");
