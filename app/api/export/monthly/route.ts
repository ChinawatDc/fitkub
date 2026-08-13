import { and, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { trackEvent } from "@/lib/analytics";
import { getDb } from "@/lib/db/client";
import { foodLogs, habitLogs, weightLogs } from "@/lib/db/schema";
import { bangkokGeneratedLabel, renderMonthlyPdfBuffer } from "@/lib/export/render-monthly-pdf";
import type { MonthlyReportLocale } from "@/lib/export/monthly-pdf";
import { LineAuthError, lineAuthErrorResponse, requireLineUser } from "@/lib/line/auth";
import { getPresignedGetUrl, uploadPrivateObject } from "@/lib/r2/client";
import { pdfBlockReason, primaryActiveGroupForUser } from "@/lib/tenant";
import { bangkokDateString, getAppBaseUrl } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { user } = await requireLineUser(req);
    const group = await primaryActiveGroupForUser(user.id);
    if (!group) {
      return NextResponse.json(
        { error: "ยังไม่มีกลุ่ม active — ยืนยันกลุ่มก่อนขอรายงาน" },
        { status: 400 },
      );
    }
    const pdfBlocked = pdfBlockReason(group);
    if (pdfBlocked) {
      return NextResponse.json({ error: pdfBlocked }, { status: 403 });
    }
    const body = (await req.json()) as {
      year?: number;
      month?: number;
      locale?: MonthlyReportLocale;
      format?: "pdf" | "txt";
    };
    const now = new Date(`${bangkokDateString()}T12:00:00+07:00`);
    const year = body.year ?? now.getFullYear();
    const month = body.month ?? now.getMonth() + 1;
    const locale: MonthlyReportLocale = body.locale === "en" ? "en" : "th";
    const format = body.format === "txt" ? "txt" : "pdf";
    if (month < 1 || month > 12 || year < 2020 || year > 2100) {
      return NextResponse.json({ error: "invalid year/month" }, { status: 400 });
    }

    const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const monthEndExclusive = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
    const startDt = new Date(`${monthStart}T00:00:00+07:00`);
    const endDt = new Date(`${monthEndExclusive}T00:00:00+07:00`);

    const db = getDb();
    const calRows = await db
      .select({
        total: sql<string>`coalesce(sum(${foodLogs.calories}), 0)`,
        meals: sql<string>`count(*)`,
        confirmed: sql<string>`coalesce(sum(case when ${foodLogs.isConfirmed} then 1 else 0 end), 0)`,
      })
      .from(foodLogs)
      .where(
        and(
          eq(foodLogs.userId, user.id),
          gte(foodLogs.loggedAt, startDt),
          lt(foodLogs.loggedAt, endDt),
          isNull(foodLogs.deletedAt),
        ),
      );

    const weights = await db
      .select()
      .from(weightLogs)
      .where(
        and(
          eq(weightLogs.userId, user.id),
          gte(weightLogs.loggedAt, monthStart),
          lt(weightLogs.loggedAt, monthEndExclusive),
        ),
      );

    const habits = await db
      .select()
      .from(habitLogs)
      .where(
        and(
          eq(habitLogs.userId, user.id),
          gte(habitLogs.loggedAt, monthStart),
          lt(habitLogs.loggedAt, monthEndExclusive),
        ),
      );

    const totalCal = Number(calRows[0]?.total || 0);
    const meals = Number(calRows[0]?.meals || 0);
    const confirmed = Number(calRows[0]?.confirmed || 0);
    const daysInMonth = new Date(year, month, 0).getDate();
    const avgCal = meals > 0 ? Math.round(totalCal / daysInMonth) : 0;
    const wSorted = [...weights].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
    const habitDays = new Set(habits.map((h) => h.loggedAt)).size;
    const displayName = user.displayName || user.lineUserId;
    const generatedAtLabel = bangkokGeneratedLabel(locale);

    const stamp = Date.now();
    const base = `exports/${user.id}/${year}-${String(month).padStart(2, "0")}-${locale}-${stamp}`;
    const expiresIn = 900;

    if (format === "txt") {
      const report = [
        `FitKub ${month}/${year} (${locale})`,
        `User: ${displayName}`,
        `Avg ~${avgCal} kcal/day · total ${Math.round(totalCal)} · meals ${meals} · confirmed ${confirmed}`,
        wSorted.length
          ? `Weight: ${wSorted[0].weightKg} → ${wSorted[wSorted.length - 1].weightKg} kg`
          : "Weight: n/a",
        `Habit days: ${habitDays}`,
        `Generated: ${generatedAtLabel}`,
        locale === "th" ? "ฟิตครับ" : "FitKub",
      ].join("\n");
      const key = `${base}.txt`;
      await uploadPrivateObject(key, Buffer.from(report, "utf8"), "text/plain; charset=utf-8");
      const url = await getPresignedGetUrl(key, expiresIn);
      await trackEvent("export_monthly", { userId: user.id });
      return NextResponse.json({
        ok: true,
        url,
        previewUrl: url,
        downloadUrl: url,
        expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
        key,
        locale,
        format,
      });
    }

    const pdfBuffer = await renderMonthlyPdfBuffer({
      locale,
      year,
      month,
      displayName,
      avgCal,
      totalCal,
      meals,
      confirmed,
      weightStart: wSorted[0]?.weightKg ?? null,
      weightEnd: wSorted[wSorted.length - 1]?.weightKg ?? null,
      habitDays,
      generatedAtLabel,
    });

    const key = `${base}.pdf`;
    await uploadPrivateObject(key, pdfBuffer, "application/pdf");
    const url = await getPresignedGetUrl(key, expiresIn);
    const previewPage = `${getAppBaseUrl()}/liff/report/monthly?year=${year}&month=${month}&locale=${locale}&url=${encodeURIComponent(url)}`;

    await trackEvent("export_monthly", { userId: user.id });

    return NextResponse.json({
      ok: true,
      url,
      previewUrl: previewPage,
      downloadUrl: url,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
      key,
      locale,
      format: "pdf",
    });
  } catch (e) {
    if (e instanceof LineAuthError) return lineAuthErrorResponse(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "export failed" },
      { status: 400 },
    );
  }
}
