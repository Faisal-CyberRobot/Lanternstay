import { randomInt } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { AppError } from "@/lib/errors";
import { addDays, eachNight, todayIn } from "@/lib/dates";
import type { Quote } from "@/lib/pricing";
import type { Guest } from "@/lib/schemas";
import { freeRooms, releaseExpiredHolds } from "./availability";
import { clearDraft, getDraft, linkBooking } from "./drafts";

export const HOLD_MINUTES = 15;
/** Time left by the server's clock, so a wrong clock on the visitor's device doesn't matter. */
export const msUntil = (time: number) => Math.max(0, time - Date.now());
export type Snapshot = {
  hotelName: string; hotelSlug: string; city: string; timezone: string; address: string; image: string;
  roomName: string; rateName: string; breakfast: boolean; freeCancelDays: number | null; quote: Quote; brand?: string; last4?: string;
};

// No 0, O, 1 or I, so a reference can be read aloud without confusion.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newReference = () => `LS-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

function present(b: typeof s.bookings.$inferSelect, now = new Date()) {
  const snapshot = JSON.parse(b.snapshotJson) as Snapshot;
  const today = todayIn(snapshot.timezone, now);
  const cancelBy = snapshot.freeCancelDays === null ? null : addDays(b.checkIn, -snapshot.freeCancelDays);
  return {
    reference: b.reference, status: b.status, checkIn: b.checkIn, checkOut: b.checkOut, guests: b.guests, quantity: b.quantity,
    totalCents: b.totalCents, holdExpiresAt: b.holdExpiresAt, guest: JSON.parse(b.guestJson) as Guest, snapshot, cancelBy,
    canCancel: b.status === "confirmed" && cancelBy !== null && today <= cancelBy && today < b.checkIn,
    past: b.checkOut <= today,
  };
}
export type Booking = ReturnType<typeof present>;

/** A booking is only ever returned to its owner; anyone else gets "not found". */
function owned(userId: number, reference: string) {
  const b = getDb().select().from(s.bookings).where(and(eq(s.bookings.reference, reference), eq(s.bookings.userId, userId))).get();
  if (!b) throw new AppError("NOT_FOUND", "We can't find that booking", 404);
  return b;
}
export function getBooking(userId: number, reference: string) {
  releaseExpiredHolds();
  return present(owned(userId, reference));
}
export function listBookings(userId: number) {
  releaseExpiredHolds();
  return getDb().select().from(s.bookings).where(and(eq(s.bookings.userId, userId), inArray(s.bookings.status, ["confirmed", "cancelled"])))
    .orderBy(desc(s.bookings.createdAt), desc(s.bookings.id)).all().map((b) => present(b));
}
/** The live hold behind a draft, if any. */
export function heldBooking(userId: number, bookingId: number | null) {
  if (!bookingId) return null;
  releaseExpiredHolds();
  const b = getDb().select().from(s.bookings).where(and(eq(s.bookings.id, bookingId), eq(s.bookings.userId, userId))).get();
  return b ? present(b) : null;
}

/** Turns the draft into a 15-minute hold on real rooms. Runs as one write transaction. */
export function createHold(userId: number, draftToken: string | undefined, expectedTotalCents: number): Booking {
  const draft = getDraft(draftToken);
  if (!draft) throw new AppError("NO_DRAFT", "Your booking session ended. Please choose a room again.", 409);
  if (!draft.guest) throw new AppError("NO_GUEST", "Add the guest details first", 409);
  const stayError = Object.values(draft.stayErrors)[0];
  if (stayError) throw new AppError("INVALID_STAY", stayError, 400);
  if (draft.quote.totalCents !== expectedTotalCents)
    throw new AppError("PRICE_CHANGED", "The price changed. Check the new total before continuing.", 409);

  const { hotel, room, rate, quote } = draft;
  const snapshot: Snapshot = {
    hotelName: hotel.name, hotelSlug: hotel.slug, city: hotel.city.name, timezone: hotel.city.timezone, address: hotel.address, image: hotel.image,
    roomName: room.name, rateName: rate.name, breakfast: rate.breakfast, freeCancelDays: rate.freeCancelDays, quote,
  };

  const booking = getDb().transaction((tx) => {
    releaseExpiredHolds(Date.now(), tx);
    // Going back and continuing again replaces this guest's earlier hold.
    if (draft.bookingId) {
      const old = tx.select().from(s.bookings).where(eq(s.bookings.id, draft.bookingId)).get();
      if (old?.status === "held" && old.userId === userId) {
        tx.delete(s.roomNights).where(eq(s.roomNights.bookingId, old.id)).run();
        tx.update(s.bookings).set({ status: "expired" }).where(eq(s.bookings.id, old.id)).run();
      }
    }
    const free = freeRooms([room.id], draft.checkIn, draft.checkOut, tx).get(room.id)!;
    if (free.length < draft.quantity) throw new AppError("SOLD_OUT", `The last ${room.name} for these dates was just booked.`, 409);
    let reference = newReference();
    while (tx.select().from(s.bookings).where(eq(s.bookings.reference, reference)).get()) reference = newReference();
    const b = tx.insert(s.bookings).values({
      reference, userId, roomTypeId: room.id, ratePlanId: rate.id, checkIn: draft.checkIn, checkOut: draft.checkOut, guests: draft.guests,
      quantity: draft.quantity, guestJson: JSON.stringify(draft.guest), snapshotJson: JSON.stringify(snapshot), totalCents: quote.totalCents,
      status: "held", holdExpiresAt: Date.now() + HOLD_MINUTES * 60_000,
    }).returning().get();
    for (const roomId of free.slice(0, draft.quantity))
      for (const night of eachNight(draft.checkIn, draft.checkOut)) tx.insert(s.roomNights).values({ roomId, night, bookingId: b.id }).run();
    return b;
  }, { behavior: "immediate" });

  linkBooking(draftToken!, booking.id);
  return present(booking);
}

export type Payment = { token: "tok_success" | "tok_declined"; brand: string; last4: string; idempotencyKey: string };

/** Simulated payment. Repeating a request with the same key never charges or books twice. */
export function pay(userId: number, reference: string, payment: Payment, draftToken?: string): { status: "succeeded" | "declined"; booking: Booking } {
  const result = getDb().transaction((tx) => {
    releaseExpiredHolds(Date.now(), tx);
    const b = tx.select().from(s.bookings).where(and(eq(s.bookings.reference, reference), eq(s.bookings.userId, userId))).get();
    if (!b) throw new AppError("NOT_FOUND", "We can't find that booking", 404);
    const earlier = tx.select().from(s.payments).where(eq(s.payments.idempotencyKey, payment.idempotencyKey)).get();
    if (earlier) {
      if (earlier.bookingId !== b.id) throw new AppError("BAD_REQUEST", "That payment key was already used", 409);
      return { status: earlier.status, booking: b };
    }
    if (b.status === "confirmed") return { status: "succeeded" as const, booking: b };
    if (b.status !== "held") throw new AppError("HOLD_EXPIRED", "Your 15-minute hold ended. Go back to the review and we will check the room again.", 409);

    const status = payment.token === "tok_success" ? ("succeeded" as const) : ("declined" as const);
    tx.insert(s.payments).values({ bookingId: b.id, idempotencyKey: payment.idempotencyKey, amountCents: b.totalCents, brand: payment.brand, last4: payment.last4, status }).run();
    if (status === "declined") return { status, booking: b };
    const snapshot = { ...(JSON.parse(b.snapshotJson) as Snapshot), brand: payment.brand, last4: payment.last4 };
    const updated = tx.update(s.bookings).set({ status: "confirmed", snapshotJson: JSON.stringify(snapshot) }).where(eq(s.bookings.id, b.id)).returning().get();
    return { status, booking: updated };
  }, { behavior: "immediate" });

  if (result.status === "succeeded") clearDraft(draftToken);
  return { status: result.status, booking: present(result.booking) };
}

export function cancel(userId: number, reference: string, now = new Date()): Booking {
  return getDb().transaction((tx) => {
    const b = owned(userId, reference);
    const view = present(b, now);
    if (b.status === "cancelled") return view;
    if (!view.canCancel) throw new AppError("NOT_CANCELLABLE", "This booking can no longer be cancelled free of charge", 409);
    tx.delete(s.roomNights).where(eq(s.roomNights.bookingId, b.id)).run();
    const updated = tx.update(s.bookings).set({ status: "cancelled" }).where(eq(s.bookings.id, b.id)).returning().get();
    return present(updated, now);
  }, { behavior: "immediate" });
}
