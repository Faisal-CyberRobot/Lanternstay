import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { nightsBetween } from "@/lib/dates";
import { quote, type Quote } from "@/lib/pricing";
import { freeRooms, releaseExpiredHolds } from "./availability";

export type City = typeof s.cities.$inferSelect;
export const listCities = () => getDb().select().from(s.cities).orderBy(asc(s.cities.id)).all();

/** Accepts "Lisbon", "lisbon" or "Lisbon, Portugal". */
export function findCity(text: string): City | undefined {
  const want = text.trim().toLowerCase();
  return listCities().find((c) => [c.slug, c.name.toLowerCase(), `${c.name}, ${c.country}`.toLowerCase()].includes(want));
}

/** Hotels with their city, amenities, review summary, room types and rate plans. */
export function loadHotels(filter: { cityId?: number; slug?: string } = {}) {
  const db = getDb();
  let rows = db.select().from(s.hotels).innerJoin(s.cities, eq(s.cities.id, s.hotels.cityId)).orderBy(asc(s.hotels.id)).all();
  if (filter.cityId) rows = rows.filter((r) => r.hotels.cityId === filter.cityId);
  if (filter.slug) rows = rows.filter((r) => r.hotels.slug === filter.slug);
  const ids = rows.map((r) => r.hotels.id);
  if (!ids.length) return [];
  const amenities = db.select().from(s.hotelAmenities).innerJoin(s.amenities, eq(s.amenities.id, s.hotelAmenities.amenityId)).where(inArray(s.hotelAmenities.hotelId, ids)).all();
  const reviews = db.select().from(s.reviews).where(inArray(s.reviews.hotelId, ids)).orderBy(desc(s.reviews.stayedOn)).all();
  const types = db.select().from(s.roomTypes).where(inArray(s.roomTypes.hotelId, ids)).orderBy(asc(s.roomTypes.id)).all();
  const rates = db.select().from(s.ratePlans).where(inArray(s.ratePlans.roomTypeId, types.map((t) => t.id))).orderBy(asc(s.ratePlans.id)).all();
  return rows.map(({ hotels: h, cities: city }) => {
    const mine = reviews.filter((r) => r.hotelId === h.id);
    return {
      ...h, city,
      image: `/images/hotels/${h.slug}.svg`,
      amenities: amenities.filter((a) => a.hotel_amenities.hotelId === h.id).map((a) => a.amenities),
      reviews: mine,
      score: mine.length ? Math.round(mine.reduce((sum, r) => sum + r.score, 0) / mine.length) / 10 : 0,
      roomTypes: types.filter((t) => t.hotelId === h.id).map((t) => ({ ...t, rates: rates.filter((r) => r.roomTypeId === t.id) })),
    };
  });
}
export type Hotel = ReturnType<typeof loadHotels>[number];
export const hotelBySlug = (slug: string) => loadHotels({ slug })[0];
export function hotelImages(hotelId: number) {
  return getDb().select().from(s.hotelImages).where(eq(s.hotelImages.hotelId, hotelId)).orderBy(asc(s.hotelImages.position)).all();
}

/** Cheapest nightly price after discount, before tax. */
export const fromPrice = (h: Hotel) => Math.min(...h.roomTypes.flatMap((t) => t.rates.map((r) => Math.round(((t.basePriceCents + r.priceDeltaCents) * (100 - h.discountPct)) / 100))));

export type RoomOffer = Hotel["roomTypes"][number] & { free: number; offers: { rate: Hotel["roomTypes"][number]["rates"][number]; quote: Quote }[] };

/**
 * Priced room options for a stay. `quantity` is the number of rooms wanted.
 * `ownBookingId` is the visitor's own unpaid hold, whose rooms still count as free to them.
 */
export function roomOffers(h: Hotel, checkIn: string, checkOut: string, quantity = 1, ownBookingId?: number | null): RoomOffer[] {
  releaseExpiredHolds();
  const held = ownBookingId ? getDb().select().from(s.bookings).where(and(eq(s.bookings.id, ownBookingId), eq(s.bookings.status, "held"))).get() : undefined;
  const free = freeRooms(h.roomTypes.map((t) => t.id), checkIn, checkOut, getDb(), held?.id);
  return h.roomTypes.map((t) => ({
    ...t,
    free: free.get(t.id)!.length,
    offers: t.rates.map((rate) => ({
      rate,
      quote: quote({ baseCents: t.basePriceCents, deltaCents: rate.priceDeltaCents, discountPct: h.discountPct, taxBps: h.city.taxBps, nights: nightsBetween(checkIn, checkOut), rooms: quantity }),
    })),
  }));
}
/** Fewest rooms of a type needed for the party, or null if it can't fit within what is free. */
export function roomsNeeded(t: { capacity: number; free: number }, guests: number, maxRooms = 4): number | null {
  const n = Math.ceil(guests / t.capacity);
  return n <= Math.min(t.free, maxRooms) ? n : null;
}
