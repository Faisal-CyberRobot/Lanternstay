import { addDays, isYmd, todayIn } from "@/lib/dates";
export type Query = Record<string, string | string[] | undefined>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Dates from the URL, or a default three-night stay two weeks out when none are given. */
export function stayFrom(q: Query, timeZone = "UTC") {
  const start = addDays(todayIn(timeZone), 14);
  const checkIn = one(q.checkIn) || start;
  const checkOut = one(q.checkOut) || addDays(isYmd(checkIn) ? checkIn : start, 3);
  const guests = Math.min(8, Math.max(1, Math.trunc(Number(one(q.guests)) || 2)));
  return { checkIn, checkOut, guests };
}
