function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

export const env = {
  get databaseUrl() {
    return required("DATABASE_URL");
  },
  get lineChannelAccessToken() {
    return required("LINE_CHANNEL_ACCESS_TOKEN");
  },
  get lineChannelSecret() {
    return required("LINE_CHANNEL_SECRET");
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
};
