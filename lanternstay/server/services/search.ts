import { AppError } from "@/lib/errors";
import { stayProblems } from "@/lib/schemas";
import { findCity, fromPrice, loadHotels, roomOffers, roomsNeeded, type Hotel } from "./catalog";

export const SORTS = { recommended: "Recommended", "price-asc": "Lowest price", "price-desc": "Highest price", score: "Guest score", stars: "Stars" } as const;
export type Sort = keyof typeof SORTS;
export const FACILITY_FILTERS = ["breakfast", "pool", "terrace", "spa", "parking"] as const;

export type SearchParams = {
  destination: string; checkIn: string; checkOut: string; guests: number;
  min?: number; max?: number; stars?: number[]; score?: number; facilities?: string[]; freeCancel?: boolean; deals?: boolean; sort?: Sort;
};
export type Result = Hotel & { roomsNeeded: number; fromCents: number; wasCents: number; totalCents: number; freeCancellation: boolean };

/** Reads search state from the URL. Unknown or malformed values are ignored. */
export function parseSearch(q: Record<string, string | string[] | undefined>): SearchParams {
  const one = (k: string) => (Array.isArray(q[k]) ? (q[k] as string[])[0] : (q[k] as string | undefined)) ?? "";
  const list = (k: string) => one(k).split(",").filter(Boolean);
  const num = (k: string) => (one(k) !== "" && Number.isFinite(Number(one(k))) && Number(one(k)) >= 0 ? Number(one(k)) : undefined);
  const sort = one("sort") as Sort;
  return {
    destination: one("destination"), checkIn: one("checkIn"), checkOut: one("checkOut"),
    guests: Math.trunc(Number(one("guests") || 2)),
    min: num("min"), max: num("max"), score: num("score"),
    stars: list("stars").map(Number).filter((n) => n >= 1 && n <= 5),
    facilities: list("facilities").filter((f) => (FACILITY_FILTERS as readonly string[]).includes(f)),
    freeCancel: one("freeCancel") === "1",
    deals: one("deals") === "1",
    sort: Object.hasOwn(SORTS, sort) ? sort : "recommended",
  };
}

export function searchProblems(p: SearchParams): Record<string, string> {
  const city = findCity(p.destination);
  const problems = stayProblems(p.checkIn, p.checkOut, city?.timezone ?? "UTC");
  if (!city) problems.destination = p.destination.trim() ? "We don't have hotels there yet. Choose a city from the list." : "Choose a destination";
  if (!Number.isInteger(p.guests) || p.guests < 1 || p.guests > 8) problems.guests = "Choose 1 to 8 guests";
  return problems;
}

export function search(p: SearchParams) {
  const problems = searchProblems(p);
  if (Object.keys(problems).length) throw new AppError("INVALID_SEARCH", Object.values(problems)[0], 400, problems);
  const city = findCity(p.destination)!;
  const hotels = loadHotels({ cityId: city.id });

  // Only hotels with a room type that fits the party and is free every night.
  const available: Result[] = [];
  for (const h of hotels) {
    const fits = roomOffers(h, p.checkIn, p.checkOut).flatMap((t) => {
      const n = roomsNeeded(t, p.guests);
      return n ? t.offers.map((o) => ({ rate: o.rate, n, nightly: o.quote.nightlyAfterDiscountCents, was: o.quote.nightlyCents, total: (rooms: number) => roomOffers(h, p.checkIn, p.checkOut, rooms).find((x) => x.id === t.id)!.offers.find((x) => x.rate.id === o.rate.id)!.quote.totalCents })) : [];
    });
    if (!fits.length) continue;
    const cheapest = fits.reduce((a, b) => (b.nightly * b.n < a.nightly * a.n ? b : a));
    available.push({ ...h, roomsNeeded: cheapest.n, fromCents: cheapest.nightly, wasCents: cheapest.was, totalCents: cheapest.total(cheapest.n), freeCancellation: fits.some((f) => f.rate.freeCancelDays !== null) });
  }

  const keep = (r: Result) =>
    (p.min === undefined || r.fromCents >= p.min * 100) && (p.max === undefined || r.fromCents <= p.max * 100) &&
    (!p.stars?.length || p.stars.includes(r.stars)) && (!p.score || r.score >= p.score) &&
    (p.facilities ?? []).every((f) => r.amenities.some((a) => a.id === f)) && (!p.freeCancel || r.freeCancellation) && (!p.deals || r.discountPct > 0);

  const by: Record<Sort, (a: Result, b: Result) => number> = {
    recommended: (a, b) => b.score * 10 + b.discountPct - (a.score * 10 + a.discountPct),
    "price-asc": (a, b) => a.fromCents - b.fromCents,
    "price-desc": (a, b) => b.fromCents - a.fromCents,
    score: (a, b) => b.score - a.score,
    stars: (a, b) => b.stars - a.stars || b.score - a.score,
  };
  const results = available.filter(keep).sort(by[p.sort ?? "recommended"]);
  const counts = (f: (r: Result) => boolean) => available.filter(f).length;
  return {
    city, results, availableCount: available.length,
    facets: {
      stars: Object.fromEntries([5, 4, 3].map((n) => [n, counts((r) => r.stars === n)])),
      scores: Object.fromEntries([9, 8.5].map((n) => [n, counts((r) => r.score >= n)])),
      facilities: Object.fromEntries(FACILITY_FILTERS.map((f) => [f, counts((r) => r.amenities.some((a) => a.id === f))])),
      freeCancel: counts((r) => r.freeCancellation),
      deals: counts((r) => r.discountPct > 0),
    },
  };
}
export { fromPrice };
