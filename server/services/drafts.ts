import { eq, lt } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { AppError } from "@/lib/errors";
import { stayProblems, type Guest } from "@/lib/schemas";
import { hotelBySlug, loadHotels, roomOffers } from "./catalog";
import { releaseHold } from "./availability";
import { hashToken, newToken } from "./tokens";

export const DRAFT_HOURS = 24;
export type DraftInput = { hotelSlug: string; checkIn: string; checkOut: string; guests: number; roomTypeId: number; ratePlanId: number; quantity: number };

function row(token: string | undefined) {
  if (!token) return undefined;
  const d = getDb().select().from(s.bookingDrafts).where(eq(s.bookingDrafts.id, hashToken(token))).get();
  return d && d.expiresAt > Date.now() ? d : undefined;
}

/** The unfinished booking, with its price and availability worked out afresh. */
export function getDraft(token: string | undefined) {
  const d = row(token);
  if (!d) return null;
  const hotelSlug = getDb().select().from(s.hotels).where(eq(s.hotels.id, d.hotelId)).get()!.slug;
  const hotel = loadHotels({ slug: hotelSlug })[0];
  const offers = roomOffers(hotel, d.checkIn, d.checkOut, d.quantity, d.bookingId);
  const room = offers.find((t) => t.id === d.roomTypeId)!;
  const offer = room.offers.find((o) => o.rate.id === d.ratePlanId)!;
  return {
    hotel, room, rate: offer.rate, quote: offer.quote,
    checkIn: d.checkIn, checkOut: d.checkOut, guests: d.guests, quantity: d.quantity,
    quotedTotalCents: d.quotedTotalCents,
    guest: d.guestJson ? (JSON.parse(d.guestJson) as Guest) : null,
    bookingId: d.bookingId,
    stayErrors: stayProblems(d.checkIn, d.checkOut, hotel.city.timezone),
  };
}
export type Draft = NonNullable<ReturnType<typeof getDraft>>;

/** Saves the room choice. Guest details survive a change of room. Returns the cookie token. */
export function saveDraft(token: string | undefined, input: DraftInput): string {
  const hotel = hotelBySlug(input.hotelSlug);
  if (!hotel) throw new AppError("NOT_FOUND", "That hotel is no longer listed", 404);
  const problems = stayProblems(input.checkIn, input.checkOut, hotel.city.timezone);
  if (Object.keys(problems).length) throw new AppError("INVALID_STAY", Object.values(problems)[0], 400, problems);
  const existing = row(token);
  const room = roomOffers(hotel, input.checkIn, input.checkOut, input.quantity, existing?.bookingId).find((t) => t.id === input.roomTypeId);
  const offer = room?.offers.find((o) => o.rate.id === input.ratePlanId);
  if (!room || !offer) throw new AppError("NOT_FOUND", "That room or rate is not offered", 404);
  if (room.capacity * input.quantity < input.guests)
    throw new AppError("TOO_SMALL", `${input.quantity} x ${room.name} sleeps ${room.capacity * input.quantity}. Add a room or choose a larger one.`, 400);

  if (room.free < input.quantity)
    throw new AppError("SOLD_OUT", `The ${room.name} is no longer available for these dates.`, 409);

  const db = getDb();
  const values = {
    hotelId: hotel.id, checkIn: input.checkIn, checkOut: input.checkOut, guests: input.guests, roomTypeId: room.id, ratePlanId: offer.rate.id,
    quantity: input.quantity, quotedTotalCents: offer.quote.totalCents, expiresAt: Date.now() + DRAFT_HOURS * 3_600_000,
  };
  db.delete(s.bookingDrafts).where(lt(s.bookingDrafts.expiresAt, Date.now())).run();
  if (existing) {
    // A hold on the earlier choice must not stay payable.
    const changed = (["hotelId", "checkIn", "checkOut", "guests", "roomTypeId", "ratePlanId", "quantity"] as const).some((k) => existing[k] !== values[k]);
    if (changed && existing.bookingId) releaseHold(existing.bookingId);
    db.update(s.bookingDrafts).set({ ...values, bookingId: changed ? null : existing.bookingId }).where(eq(s.bookingDrafts.id, existing.id)).run();
    return token!;
  }
  const fresh = newToken();
  db.insert(s.bookingDrafts).values({ id: hashToken(fresh), ...values }).run();
  return fresh;
}

export function saveGuest(token: string | undefined, userId: number, guest: Guest) {
  const d = row(token);
  if (!d) throw new AppError("NO_DRAFT", "Your booking session ended. Please choose a room again.", 409);
  const guestJson = JSON.stringify(guest);
  const changed = guestJson !== d.guestJson;
  if (changed && d.bookingId) releaseHold(d.bookingId);
  getDb().update(s.bookingDrafts).set({ guestJson, guestUserId: userId, bookingId: changed ? null : d.bookingId }).where(eq(s.bookingDrafts.id, d.id)).run();
}
/** On sign-in: guest details typed under a different account are not carried over. The room choice is. */
export function forgetOtherGuest(token: string | undefined, userId: number) {
  const d = row(token);
  if (!d || d.guestUserId === null || d.guestUserId === userId) return;
  if (d.bookingId) releaseHold(d.bookingId);
  getDb().update(s.bookingDrafts).set({ guestJson: null, guestUserId: null, bookingId: null }).where(eq(s.bookingDrafts.id, d.id)).run();
}
export function acceptPrice(token: string | undefined, totalCents: number) {
  const d = row(token);
  if (d) getDb().update(s.bookingDrafts).set({ quotedTotalCents: totalCents }).where(eq(s.bookingDrafts.id, d.id)).run();
}
export function linkBooking(token: string, bookingId: number | null) {
  getDb().update(s.bookingDrafts).set({ bookingId }).where(eq(s.bookingDrafts.id, hashToken(token))).run();
}
export function clearDraft(token: string | undefined) {
  if (token) getDb().delete(s.bookingDrafts).where(eq(s.bookingDrafts.id, hashToken(token))).run();
}
