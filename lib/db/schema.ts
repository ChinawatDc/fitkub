import {
  boolean,
  date,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  lineUserId: text("line_user_id").notNull().unique(),
  displayName: text("display_name"),
  pictureUrl: text("picture_url"),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const lineGroups = pgTable(
  "line_groups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    lineGroupId: text("line_group_id").notNull().unique(),
    groupName: text("group_name"),
    status: text("status").notNull().default("pending_verification"),
    plan: text("plan").notNull().default("free"),
    stripeCustomerId: text("stripe_customer_id"),
    stripeSubscriptionId: text("stripe_subscription_id"),
    planPeriodEnd: timestamp("plan_period_end", { withTimezone: true }),
    invitedByLineUserId: text("invited_by_line_user_id"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verificationExpiresAt: timestamp("verification_expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("line_groups_status_idx").on(t.status)],
);

export const groupMembers = pgTable(
  "group_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => lineGroups.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("group_members_group_user_uidx").on(t.groupId, t.userId)],
);

export const userProfiles = pgTable("user_profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  birthDate: date("birth_date"),
  gender: text("gender"),
  heightCm: numeric("height_cm", { precision: 5, scale: 2 }),
  startingWeightKg: numeric("starting_weight_kg", { precision: 5, scale: 2 }),
  currentWeightKg: numeric("current_weight_kg", { precision: 5, scale: 2 }),
  targetWeightKg: numeric("target_weight_kg", { precision: 5, scale: 2 }),
  targetDate: date("target_date"),
  activityLevel: text("activity_level"),
  calorieGoalPreset: text("calorie_goal_preset"),
  eatingStyle: text("eating_style"),
  ifProtocol: text("if_protocol"),
  ifWindowStart: time("if_window_start"),
  exerciseFrequency: text("exercise_frequency"),
  exerciseTypes: text("exercise_types").array(),
  occupation: text("occupation"),
  allergies: text("allergies").array(),
  medicalConditions: text("medical_conditions").array(),
  dietaryPreferences: text("dietary_preferences").array(),
  usualWakeTime: time("usual_wake_time"),
  usualSleepTime: time("usual_sleep_time"),
  notes: text("notes"),
  onboardingCompleted: boolean("onboarding_completed").default(false).notNull(),
  habitPingEnabled: boolean("habit_ping_enabled").default(true).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const weightLogs = pgTable(
  "weight_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weightKg: numeric("weight_kg", { precision: 5, scale: 2 }).notNull(),
    loggedAt: date("logged_at").notNull().defaultNow(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("weight_logs_user_logged_idx").on(t.userId, t.loggedAt)],
);

export const foodLogs = pgTable(
  "food_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    groupId: uuid("group_id").references(() => lineGroups.id),
    source: text("source").notNull().default("line_image"),
    imageR2Key: text("image_r2_key"),
    mealType: text("meal_type"),
    foodName: text("food_name"),
    calories: numeric("calories", { precision: 7, scale: 2 }),
    proteinG: numeric("protein_g", { precision: 6, scale: 2 }),
    carbsG: numeric("carbs_g", { precision: 6, scale: 2 }),
    fatG: numeric("fat_g", { precision: 6, scale: 2 }),
    aiRawResponse: jsonb("ai_raw_response"),
    lineMessageId: text("line_message_id"),
    isConfirmed: boolean("is_confirmed").default(false).notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedByUserId: uuid("deleted_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    index("food_logs_user_logged_idx").on(t.userId, t.loggedAt),
    uniqueIndex("food_logs_line_message_uidx").on(t.lineMessageId),
  ],
);

export const dailyPlans = pgTable(
  "daily_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planDate: date("plan_date").notNull(),
    tdee: numeric("tdee", { precision: 7, scale: 2 }),
    calorieBudget: numeric("calorie_budget", { precision: 7, scale: 2 }),
    suggestedMeals: jsonb("suggested_meals"),
    habitReminders: jsonb("habit_reminders"),
    summaryText: text("summary_text"),
    aiRawResponse: jsonb("ai_raw_response"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("daily_plans_user_date_uidx").on(t.userId, t.planDate)],
);

export const notificationLogs = pgTable("notification_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id),
  groupId: uuid("group_id").references(() => lineGroups.id),
  type: text("type").notNull(),
  payload: jsonb("payload"),
  sentAt: timestamp("sent_at", { withTimezone: true }).defaultNow().notNull(),
  status: text("status").default("sent").notNull(),
});

export const habitLogs = pgTable(
  "habit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    habitType: text("habit_type").notNull(),
    value: numeric("value", { precision: 8, scale: 2 }),
    note: text("note"),
    loggedAt: date("logged_at").notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("habit_logs_user_type_date_uidx").on(t.userId, t.habitType, t.loggedAt),
    index("habit_logs_user_logged_idx").on(t.userId, t.loggedAt),
  ],
);

export const weeklySummaries = pgTable(
  "weekly_summaries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weekStart: date("week_start").notNull(),
    weekEnd: date("week_end").notNull(),
    summaryText: text("summary_text").notNull(),
    payload: jsonb("payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("weekly_summaries_user_week_uidx").on(t.userId, t.weekStart)],
);

export const notificationPreferences = pgTable("notification_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  dailyPlanEnabled: boolean("daily_plan_enabled").default(true).notNull(),
  habitPingEnabled: boolean("habit_ping_enabled").default(true).notNull(),
  weeklySummaryEnabled: boolean("weekly_summary_enabled").default(true).notNull(),
  channel: text("channel").default("line_1to1").notNull(),
  timezone: text("timezone").default("Asia/Bangkok").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    groupId: uuid("group_id").references(() => lineGroups.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("analytics_events_name_created_idx").on(t.name, t.createdAt)],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => lineGroups.id, { onDelete: "cascade" }),
    stripeCustomerId: text("stripe_customer_id"),
    stripeSubscriptionId: text("stripe_subscription_id").unique(),
    status: text("status").notNull().default("inactive"),
    plan: text("plan").notNull().default("free"),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("subscriptions_group_uidx").on(t.groupId)],
);

export const exerciseLogs = pgTable(
  "exercise_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    groupId: uuid("group_id").references(() => lineGroups.id),
    source: text("source").notNull().default("line_image_dm"),
    imageR2Key: text("image_r2_key"),
    activityType: text("activity_type"),
    activityName: text("activity_name"),
    durationMin: numeric("duration_min", { precision: 7, scale: 2 }),
    distanceKm: numeric("distance_km", { precision: 7, scale: 2 }),
    caloriesBurned: numeric("calories_burned", { precision: 7, scale: 2 }),
    aiRawResponse: jsonb("ai_raw_response"),
    lineMessageId: text("line_message_id"),
    isConfirmed: boolean("is_confirmed").default(false).notNull(),
    loggedAt: timestamp("logged_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedByUserId: uuid("deleted_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    index("exercise_logs_user_logged_idx").on(t.userId, t.loggedAt),
    uniqueIndex("exercise_logs_line_message_uidx").on(t.lineMessageId),
  ],
);

export const userImageIntents = pgTable("user_image_intents", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  intent: text("intent").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const paymentSlips = pgTable(
  "payment_slips",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => lineGroups.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    requestedPlan: text("requested_plan").notNull(),
    imageR2Key: text("image_r2_key").notNull(),
    status: text("status").notNull().default("pending"),
    adminNote: text("admin_note"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("payment_slips_status_created_idx").on(t.status, t.createdAt),
    index("payment_slips_group_created_idx").on(t.groupId, t.createdAt),
  ],
);
