function isProductionRuntime() {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production"
  );
}

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

export const env = {
  get isProduction() {
    return isProductionRuntime();
  },
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get lineChannelAccessToken() {
    return required("LINE_CHANNEL_ACCESS_TOKEN");
  },
  get lineChannelSecret() {
    return required("LINE_CHANNEL_SECRET");
  },
  get lineLoginChannelId() {
    return process.env.LINE_LOGIN_CHANNEL_ID || "";
  },
  get liffId() {
    return process.env.LIFF_ID || process.env.NEXT_PUBLIC_LIFF_ID || "";
  },
  get publicLiffId() {
    return process.env.NEXT_PUBLIC_LIFF_ID || process.env.LIFF_ID || "";
  },
  get r2AccountId() {
    return required("R2_ACCOUNT_ID");
  },
  get r2AccessKeyId() {
    return required("R2_ACCESS_KEY_ID");
  },
  get r2SecretAccessKey() {
    return required("R2_SECRET_ACCESS_KEY");
  },
  get r2BucketName() {
    return required("R2_BUCKET_NAME");
  },
  get openaiApiKey() {
    return process.env.OPENAI_API_KEY || "";
  },
  get anthropicApiKey() {
    return process.env.ANTHROPIC_API_KEY || "";
  },
  get cronSecret() {
    return required("CRON_SECRET");
  },
  get stripeSecretKey() {
    return process.env.STRIPE_SECRET_KEY || "";
  },
  get stripePricePro() {
    return process.env.STRIPE_PRICE_PRO || "";
  },
  get stripeWebhookSecret() {
    return process.env.STRIPE_WEBHOOK_SECRET || "";
  },
  get sentryDsn() {
    return process.env.SENTRY_DSN || "";
  },
  get appUrl() {
    return (
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "")
    );
  },
  get lineOaAddFriendUrl() {
    return process.env.LINE_OA_ADD_FRIEND_URL || "";
  },
  /** Call from boot/health: fail if prod is missing critical keys. */
  assertProductionReady() {
    if (!isProductionRuntime()) return;
    required("DATABASE_URL");
    required("LINE_CHANNEL_ACCESS_TOKEN");
    required("LINE_CHANNEL_SECRET");
    required("CRON_SECRET");
    required("R2_ACCOUNT_ID");
    required("R2_ACCESS_KEY_ID");
    required("R2_SECRET_ACCESS_KEY");
    required("R2_BUCKET_NAME");
    if (!env.openaiApiKey && !env.anthropicApiKey) {
      throw new Error("Missing env in production: OPENAI_API_KEY or ANTHROPIC_API_KEY");
    }
    if (!env.liffId && !env.publicLiffId) {
      throw new Error("Missing env in production: LIFF_ID or NEXT_PUBLIC_LIFF_ID");
    }
  },
};
