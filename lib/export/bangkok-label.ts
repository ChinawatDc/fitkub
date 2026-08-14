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
