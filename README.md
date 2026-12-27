# Lanternstay

A hotel booking web application: search, compare, choose a room, enter guest details, pay (simulated) and manage the booking. Hotels and reviews are fictional sample data. **No real payments are taken.**

## Requirements

Node.js 22.9 or newer (tested with 22 and 24). No C++ compiler is needed: `.npmrc` stops npm from building the database library, which includes ready-made binaries.

If `npm ci` mentions `node-gyp` or Visual Studio, check that `.npmrc` is in the project folder, or run `npm ci --ignore-scripts`. If Windows reports `EPERM`, close editors and running servers for this folder, delete `node_modules` and try again.

## Run it

```bash
npm ci
```

```bash
npm run setup
```

```bash
npm run build
```

```bash
npm start
```

Open <http://localhost:3000>. For development with live reload, use `npm run dev` in place of the last two commands.

`npm start` marks cookies as secure. Chrome and Firefox accept that on `localhost`. If sign-in doesn't stick (Safari, or a plain-http address on your network), copy `.env.example` to `.env.local`.

## Android app

An offline Android version is in [lanternstay-android](lanternstay-android/README.md), with a ready-built APK.

## Demo account and test cards

| | |
|---|---|
| Email | `demo@lanternstay.test` |
| Password | `DemoStay2027!` |
| Card that succeeds | `4242 4242 4242 4242` |
| Card that is declined | `4000 0000 0000 0002` |

Any future expiry and any 3-digit code work. All other card numbers are refused in the browser; card details are never sent to the server.

## Demonstrating the whole workflow

1. On the home page choose Lisbon, dates and 2 guests, then **Search**.
2. Filter or sort, then open **Casa do Miradouro**.
3. **Choose a room**, select a rate, **Continue**.
4. Sign in with the demo account, check the guest details, **Review booking**.
5. Accept the terms, **Continue to payment** (the room is held for 15 minutes).
6. Pick a test card and **Pay**. Note the booking reference.
7. Open **My bookings**, then **Profile** from the account menu.

## Commands

| Command | Does |
|---|---|
| `npm run lint` | ESLint check |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit and service tests (in-memory database) |
| `npm run build && npm run test:e2e` | Browser tests at desktop and phone size, with a fresh database and accessibility checks |
| `npm run db:generate` | New migration after a schema change |
| `python3 scripts/catalog.py` | Regenerate sample data and illustrations |

Before the first browser test on your own computer:

```bash
npx playwright install chromium
```

To reset the data, stop the app, delete the `data/` folder and run `npm run setup` again.

## Structure

```
app/          10 pages and the JSON API (app/api)
components/   ui, layout, hotel, booking, account
lib/          rules shared by browser and server: dates, pricing, validation
server/       services (business rules), db (schema, migrations, seed)
public/       original illustrations
tests/        unit, api, e2e
design/       mockup and illustration sources from the design phase
docs/         plan, UI/UX, test results, final report
```

## The 10 pages

`/`, `/search`, `/hotels/[slug]`, `/hotels/[slug]/rooms`, `/booking/guest`, `/booking/review`, `/booking/payment`, `/booking/confirmation/[reference]`, `/bookings`, `/account`. A test fails if this list changes.
