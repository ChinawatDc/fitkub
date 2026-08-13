/** Parse "H:MM" / "HH:MM:SS" → "HH:MM" (null if missing/invalid). */
export function hhmmFromTime(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  return `${String(Number(m[1])).padStart(2, "0")}:${m[2]}`;
}

/** Normalize IF window start for Postgres `time` columns → "HH:MM:00". */
export function normalizeIfStart(value: string | null | undefined): string | null {
  const hhmm = hhmmFromTime(value);
  return hhmm ? `${hhmm}:00` : null;
}
