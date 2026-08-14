import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { env } from "@/lib/env";

export const runtime = "nodejs";

function present(name: string) {
  return Boolean(process.env[name]?.trim());
}

async function pingDatabase(): Promise<boolean> {
  if (!present("DATABASE_URL")) return false;
  try {
    const db = getDb();
    await db.execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  let productionReady: boolean | null = null;
  let productionError: string | null = null;
  if (env.isProduction) {
    try {
      env.assertProductionReady();
      productionReady = true;
    } catch (e) {
      productionReady = false;
      productionError = e instanceof Error ? e.message : "not ready";
    }
  }

  const database = await pingDatabase();

  const checks = {
    databaseUrl: present("DATABASE_URL"),
    database,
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
    ai: present("OPENAI_API_KEY") || present("ANTHROPIC_API_KEY"),
    adminAllowlist: "users.is_admin",
    productionReady,
    productionError,
  };
  const requiredOk =
    checks.databaseUrl &&
    checks.database &&
    checks.lineSecret &&
    checks.lineToken &&
    checks.liffId &&
    checks.appUrl &&
    checks.cronSecret &&
    checks.r2 &&
    (productionReady !== false);
  return NextResponse.json({ ok: requiredOk, checks });
}
