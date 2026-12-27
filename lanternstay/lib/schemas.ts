import { z } from "zod";
import { addDays, isYmd, nightsBetween, todayIn } from "./dates";

export const LIMITS = { maxNights: 30, maxAhead: 365, maxGuests: 8, maxRooms: 4, requests: 500 } as const;
export const ARRIVALS = ["15:00 to 18:00", "18:00 to 21:00", "After 21:00", "I don't know yet"] as const;
export const COUNTRIES = ["Australia", "Brazil", "Canada", "France", "Germany", "India", "Italy", "Japan", "Morocco", "Netherlands", "Pakistan", "Portugal", "Saudi Arabia", "Spain", "Sweden", "Turkey", "United Arab Emirates", "United Kingdom", "United States", "Other"] as const;

const ymd = z.string().refine(isYmd, "Choose a date");
const name = (label: string) => z.string().trim().min(1, `Enter a ${label}`).max(60, "Use 60 characters or fewer");
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a full email address, such as name@example.com"));
export const phone = z.string().trim().refine((v) => {
  const digits = v.replace(/[\s().-]/g, "");
  return /^\+?\d{7,15}$/.test(digits);
}, "Enter a phone number with 7 to 15 digits");
export const password = z.string().min(10, "Use at least 10 characters").max(128, "Use 128 characters or fewer");

export const stayShape = {
  checkIn: ymd,
  checkOut: ymd,
  guests: z.coerce.number().int().min(1, "At least 1 guest").max(LIMITS.maxGuests, `At most ${LIMITS.maxGuests} guests`),
};

/** Returns field errors for a stay, judged against today in the hotel's city. */
export function stayProblems(checkIn: string, checkOut: string, timeZone: string, now = new Date()): Record<string, string> {
  const today = todayIn(timeZone, now);
  const out: Record<string, string> = {};
  if (!isYmd(checkIn)) out.checkIn = "Choose a check-in date";
  else if (checkIn < today) out.checkIn = "Check-in can't be in the past";
  else if (checkIn > addDays(today, LIMITS.maxAhead)) out.checkIn = "Choose a date within the next 12 months";
  if (!isYmd(checkOut)) out.checkOut = "Choose a check-out date";
  else if (isYmd(checkIn)) {
    if (checkOut <= checkIn) out.checkOut = "Check-out must be after check-in";
    else if (nightsBetween(checkIn, checkOut) > LIMITS.maxNights) out.checkOut = `Stays are limited to ${LIMITS.maxNights} nights`;
  }
  return out;
}

export const guestSchema = z.object({
  firstName: name("first name"),
  lastName: name("last name"),
  email,
  phone,
  country: z.enum(COUNTRIES, "Choose a country"),
  arrival: z.enum(ARRIVALS),
  requests: z.string().trim().max(LIMITS.requests, `Use ${LIMITS.requests} characters or fewer`).default(""),
});
export type Guest = z.infer<typeof guestSchema>;

export const draftSchema = z.object({
  ...stayShape,
  hotelSlug: z.string().min(1),
  roomTypeId: z.number().int().positive(),
  ratePlanId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(LIMITS.maxRooms),
});
export const registerSchema = z.object({ firstName: name("first name"), lastName: name("last name"), email, password });
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(128) });
export const profileSchema = z.object({
  firstName: name("first name"), lastName: name("last name"), email,
  phone: z.union([z.literal(""), phone]),
  country: z.union([z.literal(""), z.enum(COUNTRIES)]),
});
export const passwordSchema = z.object({ current: z.string().min(1, "Enter your current password").max(128), next: password });
export const holdSchema = z.object({ acceptTerms: z.literal(true, "Accept the terms to continue"), expectedTotalCents: z.number().int() });
/** The browser sends only a simulated outcome, never card details. */
export const paySchema = z.object({
  token: z.enum(["tok_success", "tok_declined"]),
  brand: z.literal("Visa"),
  last4: z.string().regex(/^\d{4}$/),
  idempotencyKey: z.uuid(),
});
