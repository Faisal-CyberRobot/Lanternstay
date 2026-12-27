/** Stay dates are plain "YYYY-MM-DD" strings; arithmetic is done in UTC so it never shifts a day. */
const DAY = 86_400_000;
const toUtc = (ymd: string) => Date.parse(`${ymd}T00:00:00Z`);

export function isYmd(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(toUtc(v)) && new Date(toUtc(v)).toISOString().startsWith(v);
}
export const addDays = (ymd: string, days: number) => new Date(toUtc(ymd) + days * DAY).toISOString().slice(0, 10);
export const nightsBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY);
export const eachNight = (from: string, to: string) => Array.from({ length: nightsBetween(from, to) }, (_, i) => addDays(from, i));

/** Today's date in a given time zone. */
export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function formatDate(ymd: string, style: "short" | "long" = "long"): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC", weekday: "short", day: "numeric",
    month: style === "long" ? "long" : "short", year: "numeric",
  }).format(toUtc(ymd)).replace(",", "");
}
