import { describe, expect, it } from "vitest";
import { addDays, eachNight, isYmd, nightsBetween, todayIn } from "@/lib/dates";
import { quote } from "@/lib/pricing";
import { guestSchema, stayProblems } from "@/lib/schemas";

describe("dates", () => {
  it("counts nights across a month end and a clock change", () => {
    expect(nightsBetween("2027-03-27", "2027-04-02")).toBe(6);
    expect(eachNight("2027-02-27", "2027-03-02")).toEqual(["2027-02-27", "2027-02-28", "2027-03-01"]);
  });
  it("rejects impossible dates", () => {
    expect(isYmd("2027-02-30")).toBe(false);
    expect(isYmd("tomorrow")).toBe(false);
  });
  it("uses the hotel's own today", () => {
    const now = new Date("2027-01-01T20:00:00Z");
    expect(todayIn("Asia/Tokyo", now)).toBe("2027-01-02");
    expect(todayIn("America/New_York", now)).toBe("2027-01-01");
  });
});

describe("price", () => {
  it("matches the approved mockup", () => {
    const q = quote({ baseCents: 20000, deltaCents: 2000, discountPct: 15, taxBps: 600, nights: 3, rooms: 1 });
    expect([q.subtotalCents, q.discountCents, q.taxCents, q.totalCents, q.nightlyAfterDiscountCents]).toEqual([66000, 9900, 3366, 59466, 18700]);
  });
});

describe("stay and guest validation", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  const check = (a: string, b: string) => stayProblems(a, b, "Europe/Lisbon", now);
  it("accepts a normal stay, including check-in today", () => expect(check("2027-01-10", "2027-01-12")).toEqual({}));
  it("refuses past, reversed, same-day, too long and too far", () => {
    expect(check("2027-01-09", "2027-01-12").checkIn).toMatch(/past/);
    expect(check("2027-01-12", "2027-01-12").checkOut).toMatch(/after/);
    expect(check("2027-01-12", "2027-01-11").checkOut).toMatch(/after/);
    expect(check("2027-01-12", addDays("2027-01-12", 31)).checkOut).toMatch(/30 nights/);
    expect(check("2028-02-01", "2028-02-02").checkIn).toMatch(/12 months/);
    expect(Object.keys(check("", ""))).toEqual(["checkIn", "checkOut"]);
  });
  it("accepts names in any alphabet and refuses bad contact details", () => {
    const ok = { firstName: "Åsa", lastName: "山田", email: " A@Example.com ", phone: "+46 70-123 45 67", country: "Sweden", arrival: "After 21:00" };
    expect(guestSchema.parse(ok).email).toBe("a@example.com");
    const bad = guestSchema.safeParse({ ...ok, firstName: "  ", email: "a@b", phone: "12ab", requests: "x".repeat(501) });
    expect(bad.error!.issues.map((i) => i.path[0]).sort()).toEqual(["email", "firstName", "phone", "requests"]);
  });
});
