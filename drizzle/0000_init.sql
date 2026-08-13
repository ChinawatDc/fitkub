-- FitKub V0.1.0 initial schema
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_user_id TEXT UNIQUE NOT NULL,
  display_name TEXT,
  picture_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS line_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  line_group_id TEXT UNIQUE NOT NULL,
  group_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending_verification',
  invited_by_line_user_id TEXT,
  verified_at TIMESTAMPTZ,
  verification_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS line_groups_status_idx ON line_groups(status);

CREATE TABLE IF NOT EXISTS group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES line_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS group_members_group_user_uidx ON group_members(group_id, user_id);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  birth_date DATE,
  gender TEXT,
  height_cm NUMERIC(5,2),
  starting_weight_kg NUMERIC(5,2),
  current_weight_kg NUMERIC(5,2),
  target_weight_kg NUMERIC(5,2),
  target_date DATE,
  activity_level TEXT,
  occupation TEXT,
  allergies TEXT[],
  medical_conditions TEXT[],
  dietary_preferences TEXT[],
  usual_wake_time TIME,
  usual_sleep_time TIME,
  notes TEXT,
  onboarding_completed BOOLEAN DEFAULT false NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS weight_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weight_kg NUMERIC(5,2) NOT NULL,
  logged_at DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS weight_logs_user_date_uidx ON weight_logs(user_id, logged_at);
CREATE INDEX IF NOT EXISTS weight_logs_user_logged_idx ON weight_logs(user_id, logged_at);

CREATE TABLE IF NOT EXISTS food_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id UUID REFERENCES line_groups(id),
  source TEXT NOT NULL DEFAULT 'line_image',
  image_r2_key TEXT,
  meal_type TEXT,
  food_name TEXT,
  calories NUMERIC(7,2),
  protein_g NUMERIC(6,2),
  carbs_g NUMERIC(6,2),
  fat_g NUMERIC(6,2),
  ai_raw_response JSONB,
  is_confirmed BOOLEAN DEFAULT false NOT NULL,
  logged_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS food_logs_user_logged_idx ON food_logs(user_id, logged_at);

CREATE TABLE IF NOT EXISTS daily_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_date DATE NOT NULL,
  tdee NUMERIC(7,2),
  calorie_budget NUMERIC(7,2),
  suggested_meals JSONB,
  habit_reminders JSONB,
  summary_text TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS daily_plans_user_date_uidx ON daily_plans(user_id, plan_date);

CREATE TABLE IF NOT EXISTS notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  group_id UUID REFERENCES line_groups(id),
  type TEXT NOT NULL,
  payload JSONB,
  sent_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  status TEXT DEFAULT 'sent' NOT NULL
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  habit_type TEXT NOT NULL,
  value NUMERIC(8,2),
  logged_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
