import { beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { seed, DEMO } from "@/server/db/seed";
import { getDb, schema as s } from "@/server/db";
import { login, register } from "@/server/services/auth";
import { search, parseSearch } from "@/server/services/search";
import { hotelBySlug, roomOffers } from "@/server/services/catalog";
import { getDraft, saveDraft, saveGuest } from "@/server/services/drafts";
import { cancel, createHold, getBooking, listBookings, pay } from "@/server/services/bookings";
import { addDays, todayIn } from "@/lib/dates";

const today = todayIn("Europe/Lisbon");
const guest = { firstName: "Test", lastName: "Guest", email: "t@example.com", phone: "+15550100000", country: "Sweden" as const, arrival: "After 21:00" as const, requests: "" };
let userId = 0, otherId = 0;

beforeAll(() => {
  expect(seed()).toBe(true);
  userId = login(DEMO.email, DEMO.password).id;
  otherId = register({ firstName: "O", lastName: "Ther", email: "other@example.com", password: "password-123456" }).id;
});

/** A draft for the Deluxe double, which has exactly 2 physical rooms. */
function draft(offset: number, { quantity = 1, flexible = true, nights = 3, roomIndex = 1 } = {}) {
  const hotel = hotelBySlug("casa-do-miradouro");
  const room = hotel.roomTypes[roomIndex];
  const checkIn = addDays(today, offset);
  const token = saveDraft(undefined, { hotelSlug: hotel.slug, checkIn, checkOut: addDays(checkIn, nights), guests: 2, roomTypeId: room.id, ratePlanId: room.rates[flexible ? 1 : 0].id, quantity });
  saveGuest(token, userId, guest);
  return token;
}
const hold = (uid: number, token: string) => createHold(uid, token, getDraft(token)!.quote.totalCents);
const payment = (token: "tok_success" | "tok_declined" = "tok_success", key: string = randomUUID()) => ({ token, brand: "Visa", last4: "4242", idempotencyKey: key });

describe("search", () => {
  const base = { destination: "Lisbon, Portugal", checkIn: addDays(today, 30), checkOut: addDays(today, 33), guests: "2" };
  const run = (extra: Record<string, string> = {}) => search(parseSearch({ ...base, checkIn: base.checkIn, ...extra }));
  it("finds the six hotels in a city", () => expect(run().results).toHaveLength(6));
  it("filters and sorts", () => {
    const cheap = run({ max: "150", sort: "price-asc" }).results.map((r) => r.fromCents);
    expect(cheap.length).toBeGreaterThan(0);
    expect(cheap).toEqual([...cheap].sort((a, b) => a - b));
    expect(Math.max(...cheap)).toBeLessThanOrEqual(15000);
    expect(run({ stars: "5", facilities: "spa" }).results.map((r) => r.slug)).toEqual(["palacete-das-laranjeiras"]);
    expect(run({ freeCancel: "1" }).results).toHaveLength(5);
  });
  it("explains a bad search", () => {
    expect(() => run({ destination: "Atlantis" })).toThrow(/don't have hotels/);
    expect(() => run({ checkOut: base.checkIn })).toThrow(/after check-in/);
    expect(() => run({ guests: "20" })).toThrow(/1 to 8/);
  });
});

describe("booking", () => {
  it("goes from draft to confirmation and into My Bookings", () => {
    const token = draft(40);
    const held = hold(userId, token);
    expect(held.status).toBe("held");
    const out = pay(userId, held.reference, payment(), token);
    expect(out.booking.status).toBe("confirmed");
    expect(out.booking.reference).toMatch(/^LS-[2-9A-HJ-NP-Z]{6}$/);
    expect(listBookings(userId).map((b) => b.reference)).toContain(held.reference);
    expect(getDraft(token)).toBeNull();
  });

  it("never sells more rooms than exist", () => {
    const tokens = [draft(60), draft(60), draft(61)];
    hold(userId, tokens[0]);
    hold(otherId, tokens[1]);
    expect(() => hold(userId, tokens[2])).toThrow(/just booked/);
    expect(() => draft(62)).toThrow(/no longer available/);
    expect(roomOffers(hotelBySlug("casa-do-miradouro"), addDays(today, 63), addDays(today, 65))[1].free).toBe(2); // check-out night is free
  });

  it("the database itself refuses the same room and night twice", () => {
    const row = getDb().select().from(s.roomNights).all()[0];
    expect(() => getDb().insert(s.roomNights).values(row).run()).toThrow(/UNIQUE/);
  });

  it("releases an expired hold and refuses to take payment for it", () => {
    const token = draft(80, { quantity: 2 });
    const held = hold(userId, token);
    vi.useFakeTimers({ now: Date.now() + 16 * 60_000 });
    try {
      expect(() => pay(userId, held.reference, payment(), token)).toThrow(/hold ended/);
      expect(getBooking(userId, held.reference).status).toBe("expired");
      expect(() => hold(otherId, draft(80, { quantity: 2 }))).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });

  it("allows a retry after a decline and never pays twice", () => {
    const token = draft(100);
    const held = hold(userId, token);
    expect(pay(userId, held.reference, payment("tok_declined"), token).status).toBe("declined");
    const key = randomUUID();
    pay(userId, held.reference, payment("tok_success", key), token);
    pay(userId, held.reference, payment("tok_success", key), token);
    pay(userId, held.reference, payment(), token);
    const id = getDb().select().from(s.bookings).where(eq(s.bookings.reference, held.reference)).get()!.id;
    expect(getDb().select().from(s.payments).where(eq(s.payments.bookingId, id)).all().map((p) => p.status)).toEqual(["declined", "succeeded"]);
  });

  it("replaces the earlier hold when the guest continues again", () => {
    const token = draft(110, { quantity: 2 });
    const first = hold(userId, token);
    const second = hold(userId, token);
    expect(getBooking(userId, first.reference).status).toBe("expired");
    expect(second.status).toBe("held");
  });

  it("refuses a stale price", () => {
    const token = draft(120);
    expect(() => createHold(userId, token, 1)).toThrow(/price changed/);
  });

  it("keeps bookings private", () => {
    const token = draft(130);
    const held = hold(userId, token);
    expect(() => getBooking(otherId, held.reference)).toThrow(/can't find/);
    expect(() => pay(otherId, held.reference, payment())).toThrow(/can't find/);
    expect(() => cancel(otherId, held.reference)).toThrow(/can't find/);
  });

  it("cancels only while free cancellation is open, and frees the room", () => {
    const token = draft(140, { quantity: 2 });
    const held = hold(userId, token);
    pay(userId, held.reference, payment(), token);
    expect(cancel(userId, held.reference).status).toBe("cancelled");
    expect(() => hold(otherId, draft(140, { quantity: 2 }))).not.toThrow();

    const late = draft(2); // inside the 3-day window
    const lateHold = hold(userId, late);
    pay(userId, lateHold.reference, payment(), late);
    expect(() => cancel(userId, lateHold.reference)).toThrow(/no longer be cancelled/);

    const saver = draft(150, { flexible: false });
    const saverHold = hold(userId, saver);
    pay(userId, saverHold.reference, payment(), saver);
    expect(() => cancel(userId, saverHold.reference)).toThrow(/no longer be cancelled/);
  });

  it("limits repeated sign-in failures", () => {
    for (let i = 0; i < 5; i++) expect(() => login("nobody@example.com", "wrong")).toThrow(/incorrect/);
    expect(() => login("nobody@example.com", "wrong")).toThrow(/Too many/);
  });
});

describe("found in code review", () => {
  it("releases the hold when the booking changes, but not when nothing changes", () => {
    const token = draft(200, { quantity: 2 });
    const held = hold(userId, token);
    saveGuest(token, userId, guest);
    expect(getBooking(userId, held.reference).status).toBe("held");
    saveGuest(token, userId, { ...guest, firstName: "Changed" });
    expect(() => pay(userId, held.reference, payment())).toThrow(/hold ended/);
    expect(() => hold(otherId, draft(200, { quantity: 2 }))).not.toThrow();
  });
});
