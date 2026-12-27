# Final project report: Lanternstay

Date: 2026-12-27

## 1. Summary

Lanternstay is a working hotel booking application with exactly 10 pages: search, compare, choose a room, enter guest details, pay (simulated), and manage the booking. It runs locally with a real database. Hotels and reviews are fictional sample data in real cities.

**One mandatory criterion is not met:** the brief requires Cursor to be used throughout development, and it was not. All work was done in Claude Code. A review in Cursor was attempted after development and stopped at its weekly usage limit before doing anything.

## 2. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16.5.3, React 19.3, TypeScript 5.9 strict | Pages and API in one project; server rendering; file-based routes |
| Styling | Tailwind CSS 4.3 with design tokens | One source for colour, type and spacing |
| Database | SQLite through `better-sqlite3` 13 (WAL) | Real, persistent, transactional; nothing extra to install |
| Schema | Drizzle ORM 0.45 with migrations | Typed queries, visible constraints |
| Validation | Zod 4 | Shared by browser and server |
| Accounts | Own email and password, `scrypt`, database sessions, HTTP-only cookies | No outside service or keys |
| Tests | Vitest 5, Playwright 1.66, axe, ESLint | Rules, workflow, accessibility, code quality |

## 3. Architecture

```mermaid
flowchart TB
    subgraph browser["Browser"]
        pages["Server-rendered pages"]
        ui["Interactive components<br/>forms, filters, dialogs"]
    end

    subgraph server["Next.js server"]
        app["app/<br/>10 pages"]
        api["app/api/<br/>13 route files<br/>validate input, check session and origin"]
        services["server/services/<br/>search, availability, drafts,<br/>booking, payment, accounts"]
        dbl["server/db/<br/>Drizzle schema and transactions"]
    end

    lib["lib/<br/>dates, pricing, validation<br/>used by browser and server"]
    db[("SQLite database file")]

    pages -- "page loads" --> app
    ui -- "JSON requests" --> api
    app --> services
    api --> services
    services --> dbl
    dbl --> db
    lib -. shared rules .-> ui
    lib -. shared rules .-> services
```

The same diagram as a picture: [architecture.png](architecture.png).

- Booking rules live in services. Prices, tax, availability and capacity are calculated on the server.
- Search and filter choices live in the URL, so refresh and Back keep them.
- The unfinished booking lives in the database for 24 hours, found by an HTTP-only cookie.
- `lib/` holds rules used on both sides: dates, pricing, validation.

## 4. Database

15 tables. Money is stored in whole cents; stay dates as `YYYY-MM-DD`.

| Table | Holds |
|---|---|
| `users`, `sessions` | Accounts (password hashes) and sign-ins (token hashes) |
| `cities`, `hotels`, `hotel_images`, `amenities`, `hotel_amenities`, `reviews` | The catalogue |
| `room_types`, `rate_plans`, `rooms` | What can be sold, at what price, and the physical rooms |
| `booking_drafts` | Unfinished bookings |
| `bookings` | Reference, stay, guest, price as sold, status |
| `room_nights` | One row per booked room per night |
| `payments` | Simulated outcome, brand and last four digits |

`room_nights` has the primary key (room, night), so the database itself refuses a double booking. A booking goes `held` -> `confirmed` -> `cancelled`, or `held` -> `expired`. Full column list: `server/db/schema.ts`.

## 5. The 10 pages

| # | Page | Route | What it does |
|---|---|---|---|
| 1 | Home | `/` | Search form, destinations, highly rated stays, deals |
| 2 | Search results | `/search` | Available hotels with filters and sorting |
| 3 | Hotel details | `/hotels/[slug]` | Images, description, facilities, reviews, rooms, date change |
| 4 | Room selection | `/hotels/[slug]/rooms` | Room type, rate and number of rooms, with a live total |
| 5 | Guest information | `/booking/guest` | Sign-in if needed; validated guest form filled from the profile |
| 6 | Booking review | `/booking/review` | Everything to check, cancellation terms, acceptance |
| 7 | Payment | `/booking/payment` | Clearly labelled simulation with a 15-minute countdown |
| 8 | Confirmation | `/booking/confirmation/[reference]` | Reference, details, copy and print |
| 9 | My bookings | `/bookings` | Upcoming, past and cancelled; view and cancel |
| 10 | Profile | `/account` | Personal details, password, sign out |

Sign-in, gallery, filters and cancellation use dialogs, not pages. A test fails if the list of pages changes.

## 6. Booking workflow

1. Search by destination, dates and guests. Only hotels with enough free rooms for every night appear.
2. Open a hotel and choose a room and rate. The choice is saved as a draft.
3. Sign in if necessary and enter guest details.
4. Review. "Continue to payment" holds the rooms for 15 minutes in one database transaction.
5. Pay with a test card. Success confirms; a decline allows another try; repeating a request cannot charge twice.
6. Receive a reference such as `LS-7K4M9Q` and find the booking in My bookings.
7. Cancel while free cancellation is open; the rooms become available again.

Safeguards: steps cannot be skipped, past or impossible dates are refused, a price change must be accepted, a sold-out room is reported with guest details kept, and only the owner can see a booking.

## 7. Development method and AI tools

| Phase | Model | Tool | Outcome |
|---|---|---|---|
| 1 Planning and architecture | Claude Opus | Claude Code (cloud) | Plan approved before coding |
| 2 UI/UX design | Claude Opus | Claude Code (cloud) | Mockups of all 10 pages approved before coding |
| 3 Development | Claude Sonnet | Claude Code (cloud) | Application built |
| 4 Testing and debugging | Claude Sonnet | Claude Code (cloud) | Tests, code review, fixes |
| 5 Report | Claude Sonnet | Claude Code (cloud) | This document |

Cursor did none of the work (one attempted review hit its usage limit). Prompts are recorded word for word in `PROMPT.md`.

## 8. Testing results

Lint, type check and build pass; 22 of 22 unit and service tests pass; 41 browser tests pass with 1 skipped by design. The code review found six faults that the earlier tests had missed; all are fixed and covered. A later check with malformed input found three more crashes (junk dates, sort and notice values in the address), also fixed. A second audit, after the Android app was added, found two website faults (a saved room choice failing when the party grew, and the visitor's own held room shown as sold out on the hotel page) and four in the Android app; all are fixed. The Android app is in `lanternstay-android/`, keeps its data on the phone, and has not been verified on a device by the AI. The review and checks were done by the same AI that wrote the code. Details: `docs/03-TEST-RESULTS.md`.

## 9. Demonstration

The demonstration is local; there is no public URL, by the owner's decision. `README.md` has the commands and a walkthrough.

| | |
|---|---|
| Email | `demo@lanternstay.test` |
| Password | `DemoStay2027!` |
| Card that succeeds / is declined | `4242 4242 4242 4242` / `4000 0000 0000 0002` |

## 10. Known limitations

**Product**
- Payment is simulated; no confirmation email is sent; there is no password reset.
- Images are original illustrations, not photographs (photo services were unreachable from the build environment, and the alternative was declined).
- One room type per booking; US dollars and English only; no hotel-owner tools.
- No paging of results; each sample city has six hotels.

**Security, to address before any public use**
- Sign-in attempts are limited per email address and in memory: someone could lock another person out for a few minutes, and a restart clears the count.
- No limit on creating accounts, drafts or holds, so rooms could be held by abuse.
- Registration reveals whether an email already has an account.
- Changing the account email does not ask for the password.
- No Content Security Policy.
- `npm audit` reports 4 moderate warnings in a development-only database tool. The owner chose not to act on them.

**Operation**
- SQLite needs one server with a persistent disk.
- Developed and tested on Linux. The owner reported that the app runs and works on Windows; the test suite has not been run there, or on macOS.
- Not tested in Safari, Firefox, on physical phones or with a screen reader by ear.

**Differences from the plan**
- Native date fields instead of a custom range picker.
- Layout changes at 960 and 760 px.

## 11. Acceptance checklist

| Item | Status | Evidence |
|---|---|---|
| Exactly 10 distinct pages | Met | Page-count test |
| All 10 pages accessible | Met | Browser journey and link test |
| Complete booking workflow | Met | Browser journey, desktop and phone |
| Search works | Met | Service and browser tests |
| Booking confirmation works | Met | Browser journey |
| Booking information persists | Met | Refresh, Back and edit tests |
| My Bookings works | Met | View and cancel tests |
| Profile works | Met | Edit and password tests |
| All buttons and forms work | Met | Browser tests; print is checked up to the call to the print window |
| Navigation, validation, error handling | Met | Browser and service tests |
| No critical errors | Met | No console errors in browser tests |
| Professional, consistent design | Met in our judgement; yours to confirm | Screenshot review |
| Responsive desktop and mobile | Met in Chromium | 320 to 1280 px |
| Clear user experience | Yours to confirm | No user testing |
| Planning with Claude Opus | Met | `PROMPT.md` |
| UI/UX reviewed before implementation | Met | `PROMPT.md` 3.1 and 4.1 |
| Implementation with Claude Sonnet | Met | `PROMPT.md` 4.1 |
| Claude Code used throughout | Met | |
| **Cursor used throughout** | **Not met** | One attempted review, stopped by its usage limit |
| Prompts documented | Met | `PROMPT.md` |
| Source code, README, report | Met | This repository |
| Working demonstration | Met locally | Owner ran it on Windows; no public URL |
