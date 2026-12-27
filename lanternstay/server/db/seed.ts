import { count } from "drizzle-orm";
import { getDb, schema as s } from "./index";
import catalog from "./catalog.json";
import { hashPassword } from "../services/passwords";
import { addDays, todayIn } from "../../lib/dates";

export const DEMO = { email: "demo@lanternstay.test", password: "DemoStay2027!" };

const AMENITIES = [["breakfast", "Breakfast"], ["pool", "Pool"], ["terrace", "Terrace"], ["spa", "Spa"], ["parking", "Parking"], ["wifi", "Free Wi-Fi"], ["aircon", "Air conditioning"], ["reception", "24-hour reception"]] as const;
const ROOM_KINDS = [
  { name: "Classic double", beds: "1 double bed", size: 18, capacity: 2, factor: 1 },
  { name: "Deluxe double", beds: "1 king bed", size: 24, capacity: 2, factor: 1.25 },
  { name: "Family twin", beds: "2 double beds", size: 32, capacity: 4, factor: 2 },
  { name: "Corner suite", beds: "1 king bed and 1 sofa bed", size: 46, capacity: 3, factor: 2.4 },
];
const REVIEWS = [
  ["Inês R.", 96, "The staff remembered our names. The room was quiet and the bed was excellent."],
  ["Daniel K.", 88, "Lovely room and a very good breakfast. Bring comfortable shoes for the walk."],
  ["Aiko M.", 92, "Spotless, well located and calm at night. I would stay again."],
  ["Omar H.", 84, "Good value. Check-in took a little while at the busiest hour."],
  ["Sofia L.", 90, "Exactly as described, and the team helped us plan our days."],
] as const;

export function seed(): boolean {
  const db = getDb();
  if (db.select({ n: count() }).from(s.hotels).get()!.n > 0) return false;
  db.transaction((tx) => {
    tx.insert(s.amenities).values(AMENITIES.map(([id, label]) => ({ id, label }))).run();
    const cityIds = new Map(catalog.cities.map((c) => [c.slug, tx.insert(s.cities).values(c).returning({ id: s.cities.id }).get().id]));

    catalog.hotels.forEach((h, i) => {
      const five = h.stars === 5;
      const city = catalog.cities.find((c) => c.slug === h.city)!;
      const hotelId = tx.insert(s.hotels).values({
        cityId: cityIds.get(h.city)!, slug: h.slug, name: h.name, area: h.area, address: h.address, tagline: h.tagline,
        description: `${h.name} is a ${h.stars}-star stay in ${h.area}, ${city.name}, with ${h.roomCount} room types. Rooms are calm and simply furnished, and the team at the desk can help with tickets, tables and directions.`,
        stars: h.stars, discountPct: h.discountPct,
      }).returning({ id: s.hotels.id }).get().id;

      const images = [
        [`/images/hotels/${h.slug}.svg`, `${h.name} seen from the street`],
        [`/images/rooms/${h.slug}-2.svg`, "A double room with a city view"],
        [`/images/terraces/${h.city}.svg`, `A terrace looking over ${city.name}`],
        ["/images/breakfast.svg", "Breakfast with a croissant, coffee and juice"],
        [`/images/views/${h.city}.svg`, `${city.name} at dusk`],
      ];
      tx.insert(s.hotelImages).values(images.map(([path, alt], position) => ({ hotelId, path, alt, position }))).run();

      // Casa do Miradouro (index 0) has a fixed set; the others vary by position.
      const has: Record<string, boolean> = i === 0
        ? { wifi: true, breakfast: true, terrace: true, pool: true, aircon: true, reception: true }
        : { wifi: true, breakfast: i % 3 !== 2, terrace: i % 3 === 2 || i % 7 === 0, pool: five || i % 9 === 0, spa: five, parking: five || i % 4 === 3, aircon: i % 5 !== 4, reception: h.stars >= 4 };
      tx.insert(s.hotelAmenities).values(AMENITIES.filter(([id]) => has[id]).map(([amenityId]) => ({ hotelId, amenityId }))).run();

      const nReviews = 2 + (i % 4);
      tx.insert(s.reviews).values(Array.from({ length: nReviews }, (_, r) => {
        const [author, score, body] = REVIEWS[(i + r) % REVIEWS.length];
        return { hotelId, author, body, score: Math.min(100, Math.max(60, score + (h.stars - 4) * 4 - (i % 3))), stayedOn: `2026-${String(11 - r).padStart(2, "0")}` };
      })).run();

      ROOM_KINDS.slice(0, h.roomCount).forEach((kind, k) => {
        const base = Math.round(h.basePrice * kind.factor) * 100;
        const roomTypeId = tx.insert(s.roomTypes).values({
          hotelId, name: kind.name, beds: kind.beds, sizeM2: kind.size, capacity: kind.capacity, basePriceCents: base, image: `/images/rooms/${h.slug}-${k + 1}.svg`,
        }).returning({ id: s.roomTypes.id }).get().id;
        const flexible = { roomTypeId, name: "Flexible", priceDeltaCents: 2000, breakfast: has.breakfast ?? false, freeCancelDays: 3 };
        // Every fifth hotel sells only flexible rates, so the free-cancellation filter has something to separate.
        const saver = { roomTypeId, name: "Saver", priceDeltaCents: 0, breakfast: false, freeCancelDays: null };
        tx.insert(s.ratePlans).values(i % 6 === 5 ? [saver] : [saver, flexible]).run();
        const roomCount = k === 0 ? 5 : k === 1 ? 2 : 2;
        tx.insert(s.rooms).values(Array.from({ length: roomCount }, (_, r) => ({ roomTypeId, roomNumber: `${k + 1}0${r + 1}` }))).run();
      });
    });

    const userId = tx.insert(s.users).values({
      email: DEMO.email, passwordHash: hashPassword(DEMO.password), firstName: "Maya", lastName: "Lindqvist", phone: "+1 555 010 0142", country: "Sweden",
    }).returning({ id: s.users.id }).get().id;

    // One finished stay so that the "Past" tab has something to show.
    const casa = tx.select().from(s.roomTypes).all()[0];
    const rate = tx.select().from(s.ratePlans).all()[0];
    const checkIn = addDays(todayIn("Europe/Lisbon"), -40);
    tx.insert(s.bookings).values({
      reference: "LS-PAST24", userId, roomTypeId: casa.id, ratePlanId: rate.id, checkIn, checkOut: addDays(checkIn, 2), guests: 2, quantity: 1,
      guestJson: JSON.stringify({ firstName: "Maya", lastName: "Lindqvist", email: DEMO.email, phone: "+1 555 010 0142", country: "Sweden", arrival: "15:00 to 18:00", requests: "" }),
      snapshotJson: JSON.stringify({ hotelName: "Casa do Miradouro", hotelSlug: "casa-do-miradouro", city: "Lisbon", timezone: "Europe/Lisbon", address: "Rua do Sol 18, Graça, Lisbon", image: "/images/hotels/casa-do-miradouro.svg", roomName: casa.name, rateName: rate.name, breakfast: false, freeCancelDays: null, quote: { nights: 2, rooms: 1, nightlyCents: 16000, nightlyAfterDiscountCents: 13600, subtotalCents: 32000, discountPct: 15, discountCents: 4800, taxBps: 600, taxCents: 1632, totalCents: 28832 }, brand: "Visa", last4: "4242" }),
      totalCents: 28832, status: "confirmed", holdExpiresAt: 0,
    }).run();
  });
  return true;
}

if (process.argv[1]?.endsWith("seed.ts")) {
  console.log(seed() ? `Seeded. Demo account: ${DEMO.email} / ${DEMO.password}` : "Database already has data. Delete the data/ folder to start again.");
}
