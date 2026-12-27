import { and, eq, gte, inArray, lt, ne } from "drizzle-orm";
import { getDb, schema as s, type Db } from "../db";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Frees the rooms of holds whose 15 minutes have passed. */
export function releaseExpiredHolds(now = Date.now(), tx: Db | Tx = getDb()) {
  const stale = tx.select({ id: s.bookings.id }).from(s.bookings).where(and(eq(s.bookings.status, "held"), lt(s.bookings.holdExpiresAt, now))).all().map((b) => b.id);
  if (!stale.length) return;
  tx.delete(s.roomNights).where(inArray(s.roomNights.bookingId, stale)).run();
  tx.update(s.bookings).set({ status: "expired" }).where(inArray(s.bookings.id, stale)).run();
}

/** Gives back the rooms of one hold, when the guest changes what they are booking. */
export function releaseHold(bookingId: number, tx: Db | Tx = getDb()) {
  const b = tx.select().from(s.bookings).where(eq(s.bookings.id, bookingId)).get();
  if (b?.status !== "held") return;
  tx.delete(s.roomNights).where(eq(s.roomNights.bookingId, b.id)).run();
  tx.update(s.bookings).set({ status: "expired" }).where(eq(s.bookings.id, b.id)).run();
}

/** Physical rooms of the given types that are free on every night of the stay, grouped by room type. */
export function freeRooms(roomTypeIds: number[], checkIn: string, checkOut: string, tx: Db | Tx = getDb(), ignoreBookingId?: number | null): Map<number, number[]> {
  const out = new Map<number, number[]>(roomTypeIds.map((id) => [id, []]));
  if (!roomTypeIds.length) return out;
  const taken = new Set(
    tx.select({ roomId: s.roomNights.roomId }).from(s.roomNights).innerJoin(s.rooms, eq(s.rooms.id, s.roomNights.roomId))
      .where(and(inArray(s.rooms.roomTypeId, roomTypeIds), gte(s.roomNights.night, checkIn), lt(s.roomNights.night, checkOut),
        ignoreBookingId ? ne(s.roomNights.bookingId, ignoreBookingId) : undefined)).all().map((r) => r.roomId),
  );
  for (const room of tx.select().from(s.rooms).where(inArray(s.rooms.roomTypeId, roomTypeIds)).orderBy(s.rooms.id).all())
    if (!taken.has(room.id)) out.get(room.roomTypeId)!.push(room.id);
  return out;
}
