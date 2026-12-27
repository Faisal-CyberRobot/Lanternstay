import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () => integer("id").primaryKey({ autoIncrement: true });
const createdAt = () => integer("created_at").notNull().$defaultFn(() => Date.now());

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull().default(""),
  country: text("country").notNull().default(""),
  createdAt: createdAt(),
});

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
});

export const cities = sqliteTable("cities", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  country: text("country").notNull(),
  timezone: text("timezone").notNull(),
  taxBps: integer("tax_bps").notNull(),
});

export const hotels = sqliteTable("hotels", {
  id: id(),
  cityId: integer("city_id").notNull().references(() => cities.id),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  area: text("area").notNull(),
  address: text("address").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  stars: integer("stars").notNull(),
  discountPct: integer("discount_pct").notNull().default(0),
}, (t) => [check("hotel_stars", sql`${t.stars} between 1 and 5`), check("hotel_discount", sql`${t.discountPct} between 0 and 90`)]);

export const hotelImages = sqliteTable("hotel_images", {
  id: id(),
  hotelId: integer("hotel_id").notNull().references(() => hotels.id, { onDelete: "cascade" }),
  path: text("path").notNull(),
  alt: text("alt").notNull(),
  position: integer("position").notNull(),
});

export const amenities = sqliteTable("amenities", { id: text("id").primaryKey(), label: text("label").notNull() });

export const hotelAmenities = sqliteTable("hotel_amenities", {
  hotelId: integer("hotel_id").notNull().references(() => hotels.id, { onDelete: "cascade" }),
  amenityId: text("amenity_id").notNull().references(() => amenities.id),
}, (t) => [primaryKey({ columns: [t.hotelId, t.amenityId] })]);

export const reviews = sqliteTable("reviews", {
  id: id(),
  hotelId: integer("hotel_id").notNull().references(() => hotels.id, { onDelete: "cascade" }),
  author: text("author").notNull(),
  score: integer("score_tenths").notNull(),
  body: text("body").notNull(),
  stayedOn: text("stayed_on").notNull(),
}, (t) => [check("review_score", sql`${t.score} between 10 and 100`)]);

export const roomTypes = sqliteTable("room_types", {
  id: id(),
  hotelId: integer("hotel_id").notNull().references(() => hotels.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  beds: text("beds").notNull(),
  sizeM2: integer("size_m2").notNull(),
  capacity: integer("capacity").notNull(),
  basePriceCents: integer("base_price_cents").notNull(),
  image: text("image").notNull(),
}, (t) => [check("room_capacity", sql`${t.capacity} > 0`), check("room_price", sql`${t.basePriceCents} > 0`)]);

export const ratePlans = sqliteTable("rate_plans", {
  id: id(),
  roomTypeId: integer("room_type_id").notNull().references(() => roomTypes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  priceDeltaCents: integer("price_delta_cents").notNull(),
  breakfast: integer("breakfast", { mode: "boolean" }).notNull(),
  freeCancelDays: integer("free_cancel_days"), // null = non-refundable
});

export const rooms = sqliteTable("rooms", {
  id: id(),
  roomTypeId: integer("room_type_id").notNull().references(() => roomTypes.id, { onDelete: "cascade" }),
  roomNumber: text("room_number").notNull(),
});

export const bookingDrafts = sqliteTable("booking_drafts", {
  id: text("id").primaryKey(), // hash of the cookie token
  hotelId: integer("hotel_id").notNull().references(() => hotels.id),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out").notNull(),
  guests: integer("guests").notNull(),
  roomTypeId: integer("room_type_id").notNull().references(() => roomTypes.id),
  ratePlanId: integer("rate_plan_id").notNull().references(() => ratePlans.id),
  quantity: integer("quantity").notNull(),
  quotedTotalCents: integer("quoted_total_cents").notNull(),
  guestJson: text("guest_json"),
  guestUserId: integer("guest_user_id"), // who typed the guest details
  bookingId: integer("booking_id"),
  expiresAt: integer("expires_at").notNull(),
});

export const bookings = sqliteTable("bookings", {
  id: id(),
  reference: text("reference").notNull().unique(),
  userId: integer("user_id").notNull().references(() => users.id),
  roomTypeId: integer("room_type_id").notNull().references(() => roomTypes.id),
  ratePlanId: integer("rate_plan_id").notNull().references(() => ratePlans.id),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out").notNull(),
  guests: integer("guests").notNull(),
  quantity: integer("quantity").notNull(),
  guestJson: text("guest_json").notNull(),
  snapshotJson: text("snapshot_json").notNull(), // names and prices as sold
  totalCents: integer("total_cents").notNull(),
  status: text("status", { enum: ["held", "confirmed", "cancelled", "expired"] }).notNull(),
  holdExpiresAt: integer("hold_expires_at").notNull(),
  createdAt: createdAt(),
}, (t) => [check("booking_dates", sql`${t.checkOut} > ${t.checkIn}`), index("booking_user").on(t.userId), index("booking_hold").on(t.status, t.holdExpiresAt)]);

/** One row per booked night of a physical room. The primary key is what makes double booking impossible. */
export const roomNights = sqliteTable("room_nights", {
  roomId: integer("room_id").notNull().references(() => rooms.id),
  night: text("night").notNull(),
  bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.roomId, t.night] }), index("night_booking").on(t.bookingId)]);

/** Simulated payments. No card number, expiry or security code is ever stored. */
export const payments = sqliteTable("payments", {
  id: id(),
  bookingId: integer("booking_id").notNull().references(() => bookings.id),
  idempotencyKey: text("idempotency_key").notNull(),
  amountCents: integer("amount_cents").notNull(),
  brand: text("brand").notNull(),
  last4: text("last4").notNull(),
  status: text("status", { enum: ["succeeded", "declined"] }).notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("payment_key").on(t.idempotencyKey)]);
