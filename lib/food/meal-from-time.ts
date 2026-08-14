export type ClockMealType = "breakfast" | "lunch" | "dinner" | "snack";

const TZ = "Asia/Bangkok";

/** Minutes from midnight in Asia/Bangkok. */
export function bangkokMinutesOfDay(at: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(at);
  const rawHour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const hour = rawHour === 24 ? 0 : rawHour;
  return hour * 60 + minute;
}

/**
 * Meal from send time (Bangkok), not from the photo.
 * 04:00–10:59 breakfast · 11:00–14:29 lunch · 14:30–20:59 dinner · else snack (late).
 */
export function mealTypeFromLocalTime(at: Date | string = new Date()): ClockMealType {
  const when = typeof at === "string" ? new Date(at) : at;
  const m = bangkokMinutesOfDay(Number.isNaN(when.getTime()) ? new Date() : when);
  if (m >= 4 * 60 && m < 11 * 60) return "breakfast";
  if (m >= 11 * 60 && m < 14 * 60 + 30) return "lunch";
  if (m >= 14 * 60 + 30 && m < 21 * 60) return "dinner";
  return "snack";
}
