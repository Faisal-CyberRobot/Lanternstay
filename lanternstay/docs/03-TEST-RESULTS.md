# Test results

Run on 2026-12-27 in a Linux cloud container, Node 22.24, Chromium. Clean install, lint, type check, build, unit tests and browser tests were repeated on Node 24.24 with npm 11. Automated tests have not been run on Windows or macOS.

On 2026-12-27 the project owner reported running and testing the app on their own Windows computer (Node 24) and that it worked. Which steps they tried was not recorded.

## Summary

| Check | Result |
|---|---|
| ESLint (Next.js core web vitals and TypeScript rules) | Passes |
| TypeScript, strict | Passes |
| Production build | Passes |
| Unit and service tests | 22 of 22 |
| Browser tests, desktop (1280 px) and phone (390 px) runs | 37 passed, 1 skipped by design (the width test sets its own sizes) |
| Widths 320, 768 and 1024 px on 10 pages | No sideways scrolling, no accessibility violations, no clipped date fields or tabs |
| Accessibility (axe, WCAG 2.0 to 2.2 A and AA) | No violations on the 10 pages and the dialog and error states tested |
| Console errors and uncaught exceptions during browser tests | None (expected 4xx responses excluded) |
| Clean copy: `npm ci`, seed, lint, type check, build, unit tests | Passes |

## What the browser tests cover

| Area | Situations |
|---|---|
| Whole journey | Search validation, search, filters, sort and refresh, gallery, room choice, sign-up, guest validation, edit and return, terms, refresh during the hold, refused card, declined card, payment, Back after payment |
| After booking | My bookings, details, cancel, profile edit, password change, sign out |
| Guard rails | Skipping steps, bad URLs, past dates, unknown hotel, cross-site and signed-out requests, another visitor opening a booking |
| Contention | A room selling out mid-booking; 20 accounts booking a two-room type at once (2 accepted, 18 refused) |
| Other controls | Copy reference, print, keep booking, suggested dates, update dates, gallery previous and close, header sign out |
| Time and price | Countdown reaching zero; a price change that must be accepted |
| Links | Internal links collected from five pages all answer; images on the last of them load |

## Code review

The server code, pages and interactive components were read through by hand. The reviewer was the same AI that wrote the code, so this is **not an independent review**.

Each fault below was first reproduced by a failing test (`tests/e2e/review.spec.ts`), then fixed.

| Fault | Effect | Fix |
|---|---|---|
| Your own unpaid hold counted against you | Going back to Rooms could show your room as "Sold out" | Own hold is ignored when counting free rooms |
| Changing the booking kept the old hold | The payment page could show the new room and charge for the old one | A change releases the hold |
| Unfinished booking was not tied to an account | After a session expired, the next person to sign in on that browser saw the previous guest's details | Guest details are cleared for a different account |
| Dialog padding counted as "outside" | Clicking just inside a dialog closed it | Padding moved inside |
| `Origin: null` requests | Server error instead of a refusal | Refused with 403 |
| Party needing two rooms | Price read as for the whole party | Now says "a room a night" and the number of rooms |

Smaller fixes from the review: a new payment key when the card changes, errors clear on edit in three more forms, and sign-out failures are reported instead of being ignored.

## Second check: malformed input

805 requests with junk in addresses, request bodies and cookies were sent to a local copy, watching both the responses and the server log. The first run found crashes; after the fixes there were no failures and no server errors.

| Fault | Fix |
|---|---|
| A nonsense date in the search address crashed the results page and the search form | Dates are checked before any date calculation |
| `sort=__proto__` caused a server error | Only the listed sort names are accepted |
| `notice=toString` or `notice=__proto__` crashed the hotel page | Only the listed notice codes are accepted |

A browser test now covers these.

## Problems found by testing and fixed

| Found by | Problem | Fix |
|---|---|---|
| Browser test | A ticked filter did not show until the server answered | Controls update immediately |
| Browser test | Back after payment showed the old payment form | Full page load after success |
| Accessibility check | Phone room list unreachable by keyboard; links in sentences marked by colour only | Focusable region; underlines |
| Screenshot review | Menu and Filters buttons showed on desktop | Style order corrected; test added |
| Screenshot review | Upcoming booking steps vanished on phones | Separate label class; test added |
| Screenshot review | Field errors stayed after correction | Errors clear on edit; test added |
| Screenshot review | Home image and room images cropped badly | Cropping adjusted |
| Screenshot review at 320 px | Date fields cut off the year; third bookings tab clipped | Fields stack; tighter tabs; check added |
| Owner, on Windows | Install failed: npm 11 compiled the database library, which needs Visual Studio | `.npmrc` turns install scripts off |
| Review for Windows | Test server used `rm`; page-count test assumed `/` in paths | Both made portable |
| Lint | State set inside effects; clock read while rendering | Rewritten |

## Not tested

- Safari, Firefox and physical phones
- Screen reader by ear, and a full keyboard-only walkthrough
- Sustained load, or more than one server process
- A public deployment
