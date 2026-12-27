# Phase 1: Requirements and architecture

Status: **approved 2026-12-27** and implemented.

Changes made during implementation:

- Dates use the browser's own date fields, not a custom range picker.
- The guest score filter, a "Deals only" filter, `PATCH /api/draft` (accept a new price) and `components/account` were added.
- Sorting on phones is the same select as on desktop; filters open in a dialog.
- Layout switches to one column at 960 px and to the phone layout at 760 px.
- Search results are not paginated.
- `booking_drafts` records which account typed the guest details (`guest_user_id`, not the `user_id` shown in section 4).

## 1. Concept

**Lanternstay** (working name, trademark not checked) is a booking site for a small, hand-picked set of city hotels. Hotels and reviews are fictional sample data, set in real cities.

| Target user | Needs | How the plan answers |
|---|---|---|
| Leisure couple | Compare on look, price, rating | Photo-led results, filters, sorting |
| Business traveller | Book fast, change plans | Saved profile prefills the guest form; flexible rate; self-service cancel |
| Family or small group | Enough beds, honest total | Capacity checks, up to 4 rooms, full price including tax before payment |

Seed data: 6 cities x 6 hotels = 36 hotels, 3-4 room types each. This gives filters and sorting enough to work on.

Out of scope: hotel-owner/admin tools, real payments, real email, multiple currencies or languages, mixed room types in one booking.

## 2. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript strict | Pages and APIs in one project, server rendering, file-based routes that make "exactly 10 pages" countable |
| Styling | Tailwind CSS 4 with design tokens | One source for colour, type and spacing |
| Database | SQLite through `better-sqlite3` (WAL mode) | Real, persistent, transactional; no database server to install for the demo |
| Schema and queries | Drizzle ORM and migrations | Typed queries; constraints stay visible in the schema |
| Validation | Zod | The same rules run in browser and server |
| Accounts | Own email/password: Node `scrypt`, database sessions, HTTP-only cookies | Small surface, no outside service or keys |
| Tests | Vitest and Playwright | Rules and APIs; the whole workflow on desktop and mobile |

### What was checked before choosing

Throwaway test, 20 simultaneous attempts on one room. The correct result is 2 accepted, because the attempts ask for nights 1-2, 2-3 or 3-4, and at most two of those can coexist; a lone 2-3 booking would also be valid.

| Setup | Accepted | Refused as conflict | Wrongly gave up on locks |
|---|---|---|---|
| `@libsql/client`, default mode | 1 | 13 | 6 |
| `@libsql/client`, WAL | 2 | 14 | 4 |
| **`better-sqlite3`, WAL** | **2** | **18** | **0** |

None of them double-booked. Next.js with `better-sqlite3` also completed a production build here on Node 22.

**Trade-off:** SQLite is a file, so a public deployment needs a host with a persistent disk (a container host or VPS). Hosts with only temporary disks, such as Vercel functions, would lose bookings. **Decision (2026-12-27):** no public hosting for now, so SQLite stays. Moving to such a host later would mean switching to PostgreSQL.

## 3. System architecture

```
Browser
  Server-rendered pages + small client components (forms, filters, dialogs)
      | page loads                    | fetch, JSON
      v                               v
  app/ (10 pages)               app/api/ (route handlers)
      |                               |  parse with Zod, check session
      +---------------+---------------+
                      v
  server/services   search, availability, pricing, booking, payment, auth
                      v
  server/db         Drizzle schema, transactions  ->  data/lanternstay.db
```

Rules:

- Pages and API handlers contain no business rules; services do.
- Prices, tax, availability and capacity are always calculated on the server. Prices sent by a browser are ignored.
- Search state lives in the URL, so it can be shared, refreshed and used with Back. The unfinished booking lives in the database, keyed by an HTTP-only cookie. No global client store is needed.

```
lanternstay/
  app/            10 pages, api/, layout, error and not-found states
  components/     ui/ (buttons, fields...), booking/, hotel/, layout/
  lib/            shared Zod schemas, dates, money
  server/         db/ (schema, migrations, seed), services/
  public/images/  hotel images
  tests/          unit/, api/, e2e/
  docs/  PROMPT.md  README.md  .env.example
```

### API

| Method and path | Purpose |
|---|---|
| `POST /api/auth/register`, `login`, `logout` | Accounts, used by the sign-in dialog |
| `GET /api/cities?q=` | Destination suggestions |
| `GET /api/hotels` | Search, filter, sort, paginate |
| `GET /api/hotels/:slug/availability` | Rooms and prices for dates |
| `GET / PUT /api/draft`, `PUT /api/draft/guest` | Unfinished booking |
| `POST /api/bookings` | Turn the draft into a 15-minute hold |
| `POST /api/bookings/:ref/pay` | Simulated payment |
| `GET /api/bookings`, `POST /api/bookings/:ref/cancel` | My Bookings |
| `GET / PATCH /api/account`, `POST /api/account/password` | Profile |

Errors share one shape: `{ error: { code, message, fields? } }`.

## 4. Database schema

Money is whole cents (USD). Stay dates are `YYYY-MM-DD`; the check-out night is not charged or blocked.

| Table | Key columns | Rules |
|---|---|---|
| `users` | id, email, password_hash, first_name, last_name, phone, country | email unique, lower-cased |
| `sessions` | token_hash, user_id, expires_at | only a hash of the token is stored |
| `cities` | id, name, country, timezone, tax_bps | timezone decides what "today" means |
| `hotels` | id, city_id, slug, name, description, address, stars, discount_pct | slug unique |
| `hotel_images` | hotel_id, path, alt, position | alt required |
| `amenities`, `hotel_amenities` | id, label / hotel_id, amenity_id | many-to-many |
| `reviews` | hotel_id, author, score 1-10, body, stayed_on | average is computed |
| `room_types` | id, hotel_id, name, beds, size_m2, capacity, base_price_cents | capacity > 0, price > 0 |
| `rate_plans` | id, room_type_id, name, price_delta_cents, breakfast, free_cancel_days | null = non-refundable |
| `rooms` | id, room_type_id, room_number | the physical rooms |
| `booking_drafts` | id, user_id?, hotel, dates, guests, room type, rate, quantity, guest_json, expires_at | one per browser |
| `bookings` | id, reference, user_id, room_type_id, rate_plan_id, dates, guests, quantity, guest details, price snapshot, status, hold_expires_at | reference unique; check_out > check_in |
| `room_nights` | room_id, night, booking_id | **primary key (room_id, night)** |
| `payments` | id, booking_id, idempotency_key, amount_cents, brand, last4, status | key unique; no card number, expiry or CVC |

```
cities 1-* hotels 1-* room_types 1-* rooms 1-* room_nights *-1 bookings
                  |             1-* rate_plans 1-* bookings *-1 users 1-* sessions
                  1-* hotel_images, reviews             1-* payments
                  *-* amenities
```

**Double booking is blocked by the database itself:** each booked night of each physical room is one row, and the primary key permits only one. Holding, cancelling and expiring add or remove those rows in a transaction. Prices and names are copied into the booking so later changes do not rewrite history.

Booking status: `held -> confirmed -> cancelled`, or `held -> expired`. "Upcoming" and "past" are worked out from dates.

## 5. The 10 pages

| # | Page | Route | Reached from |
|---|---|---|---|
| 1 | Home | `/` | Logo |
| 2 | Search results | `/search` | Search form, header "Hotels", deals |
| 3 | Hotel details | `/hotels/[slug]` | Hotel card |
| 4 | Room selection | `/hotels/[slug]/rooms` | "Choose a room" |
| 5 | Guest information | `/booking/guest` | Select a rate |
| 6 | Booking review | `/booking/review` | Guest form |
| 7 | Payment | `/booking/payment` | "Continue to payment" |
| 8 | Confirmation | `/booking/confirmation/[reference]` | Successful payment |
| 9 | My bookings | `/bookings` | Header |
| 10 | Profile | `/account` | Header account menu |

Sign-in and registration are one dialog, and booking details on page 9 reopen the confirmation page, so neither adds a page. Not-found and crash screens are states, not pages. An automated test will count the page files and fail unless there are 10.

## 6. Booking workflow

1. **Search.** Destination, dates, guests go into the URL.
2. **Results.** Only hotels with a room that is free every night and fits the party.
3. **Details.** Photos, facilities, reviews, room preview, availability for the dates.
4. **Rooms.** Choose room type, rate and quantity; a draft is saved.
5. **Guest information.** Signed-out visitors get the sign-in dialog here; the draft survives. Profile data prefills the form.
6. **Review.** Price and availability are recalculated. "Continue to payment" holds the room for 15 minutes.
7. **Payment (simulated).** Success confirms; decline allows a retry while the hold lasts.
8. **Confirmation.** Unique reference such as `LS-7K4M9Q`.
9. **My bookings.** View; cancel if the rate allows, which frees the room.

Opening a later step directly, without the earlier data, sends the user to the first incomplete step with an explanation.

**Simulated payment:** labelled on the page. The form accepts only published test numbers and refuses any other number in the browser. The server receives only an outcome token, card brand and last four digits.

## 7. Validation and error scenarios

| Field | Rule |
|---|---|
| Destination | Must match a listed city |
| Check-in | Today or later in the hotel's city; at most 365 days ahead |
| Check-out | After check-in; 1-30 nights |
| Guests / rooms | 1-8 / 1-4; guests must fit capacity x rooms |
| Names | 1-60 characters; any alphabet |
| Email / phone | Valid email / 7-15 digits, optional `+` |
| Special requests | Up to 500 characters |
| Password | 10-128 characters |
| Terms | Must be accepted on review |

| Scenario | Response |
|---|---|
| Room sold while booking | Back to rooms, message names what changed, guest data kept |
| Price changed | Review shows old and new; user must accept |
| Hold expires | Rooms released; return to review to try again |
| Payment declined | Reason and retry; hold continues |
| Pay clicked twice or connection lost | Idempotency key: one payment, one booking |
| Another user's booking reference | Not found; its existence is not revealed |
| Repeated sign-in failures | Temporary limit, same message for unknown email and wrong password |
| Unknown hotel, no results, server error | Designed state with a way forward |

Also: same-origin check on every write, parameterised queries, escaped output, `Secure` cookies in production, no personal data in logs.

## 8. Roadmap

| Phase | Work | Finished when |
|---|---|---|
| 1 Planning | This document | You approve |
| 2 UI/UX | Visual mockups of all 10 pages, desktop and mobile | You approve |
| Before 3a | **Remind the owner to switch the session model from Opus to Sonnet** | Model switched |
| 3a Foundation | Project, schema, seed, components, layout | Seed runs; constraint tests pass |
| 3b Discovery | Pages 1-3, search, filters, sorting | Search tests pass |
| 3c Booking | Pages 4-8, accounts, holds, payment | Full workflow passes end to end |
| 3d Account | Pages 9-10, cancellation | Ownership and cancel tests pass |
| 4 Testing | Full matrix, accessibility, code review, fixes | No open critical issues |
| 5 Delivery | README, report, local demo | Acceptance checklist verified |

## 9. Testing strategy

| Level | Covers |
|---|---|
| Unit | Dates, nights, tax, discount, capacity, cancellation deadline, schemas |
| API with a real temporary database | Search, simultaneous bookings for the last room, hold expiry, duplicate payment, ownership |
| End to end, 1440 px and 390 px | Search to confirmation, decline and retry, refresh and Back at each step, every link and form, step skipping |
| Automated checks | Exactly 10 pages, accessibility (axe), no console errors, type check, lint |
| Manual | Screenshot review of each page in both sizes |

Results will be recorded as run, failures included.

## 10. Documentation structure

| File | Contents | When |
|---|---|---|
| `docs/01-ARCHITECTURE.md` | This plan | Now |
| `docs/02-UI-UX.md` | Design system and page specifications | Now, expanded in phase 2 |
| `PROMPT.md` | Actual prompts, model per phase, issues | Now, then continuously |
| `README.md`, `.env.example` | Setup, commands, demo account | Phase 3a |
| `docs/03-TEST-RESULTS.md` | Test evidence | Phase 4 |
| `docs/04-FINAL-REPORT.md` | Report and completed checklist | Phase 5 |
