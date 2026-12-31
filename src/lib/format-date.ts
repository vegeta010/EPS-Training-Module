const DISPLAY_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const DISPLAY_DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

function parseDateInput(value: string | Date): Date {
  if (value instanceof Date) return value;
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T00:00:00Z`);
  }
  // Handle SQLite datetime('now') format: "YYYY-MM-DD HH:MM:SS"
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return new Date(`${trimmed.replace(" ", "T")}Z`);
  }
  return new Date(trimmed);
}

/**
 * Formats an ISO date or timestamp into "01 Dec 2026" in UTC so SSR/CSR
 * rendering is deterministic and never shifts dates across timezones.
 */
export function formatDisplayDate(
  value: string | Date | null | undefined,
  fallback = "—"
): string {
  if (!value) return fallback;
  const date = parseDateInput(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return DISPLAY_DATE_FORMATTER.format(date).replace(",", "");
}

/**
 * Formats an ISO timestamp into "01 Dec 2026, 14:30" in UTC.
 */
export function formatDisplayDateTime(
  value: string | Date | null | undefined,
  fallback = "—"
): string {
  if (!value) return fallback;
  const date = parseDateInput(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const parts = DISPLAY_DATE_TIME_FORMATTER.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")}`;
}
