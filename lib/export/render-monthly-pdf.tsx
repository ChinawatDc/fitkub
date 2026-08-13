import { renderToBuffer } from "@react-pdf/renderer";
import { createElement, type ReactElement } from "react";
import { MonthlyReportDocument, type MonthlyReportData } from "@/lib/export/monthly-pdf";
import { ensurePdfFonts } from "@/lib/export/pdf-fonts";

export async function renderMonthlyPdfBuffer(data: MonthlyReportData): Promise<Buffer> {
  ensurePdfFonts();
  const element = createElement(MonthlyReportDocument, { data }) as ReactElement;
  const buf = await renderToBuffer(element as Parameters<typeof renderToBuffer>[0]);
  return Buffer.from(buf);
}

export function bangkokGeneratedLabel(locale: "th" | "en", date = new Date()): string {
  const fmt = new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-GB", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${fmt.format(date)} (Asia/Bangkok)`;
}
