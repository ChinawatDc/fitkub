import { renderToBuffer } from "@react-pdf/renderer";
import { MonthlyReportDocument, type MonthlyReportData } from "@/lib/export/monthly-pdf";

export async function renderMonthlyPdfBuffer(data: MonthlyReportData): Promise<Buffer> {
  const buf = await renderToBuffer(<MonthlyReportDocument data={data} />);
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
