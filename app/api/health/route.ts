import { NextResponse } from "next/server";

export const runtime = "nodejs";

function present(name: string) {
  return Boolean(process.env[name]?.trim());
}

export async function GET() {
  const checks = {
    databaseUrl: present("DATABASE_URL"),
    lineSecret: present("LINE_CHANNEL_SECRET"),
    lineToken: present("LINE_CHANNEL_ACCESS_TOKEN"),
    liffId: present("LIFF_ID") || present("NEXT_PUBLIC_LIFF_ID"),
    appUrl: present("NEXT_PUBLIC_APP_URL"),
    cronSecret: present("CRON_SECRET"),
    r2:
      present("R2_ACCOUNT_ID") &&
      present("R2_ACCESS_KEY_ID") &&
      present("R2_SECRET_ACCESS_KEY") &&
      present("R2_BUCKET_NAME"),
    adminAllowlist: present("ADMIN_LINE_USER_IDS"),
  };
  const requiredOk =
    checks.databaseUrl &&
    checks.lineSecret &&
    checks.lineToken &&
    checks.liffId &&
    checks.appUrl &&
    checks.cronSecret &&
    checks.r2;
  return NextResponse.json({ ok: requiredOk, checks });
}
