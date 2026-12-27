# UI/UX plan

Status: plan approved 2026-12-27. **Mockups of all 10 pages are drawn and awaiting approval.** Sources: `design/art.py` (illustrations), `design/build.py` (pages, one responsive source for 1280 and 390 px).

## Direction

Calm, image-led and precise. Hotel images supply the colour; the interface stays white and deep green. The signature element is the **key tag**: a rounded tag with a punched hole, used only for the nightly price on hotel cards and for the booking reference on confirmation.

## Colour

Contrast ratios were calculated; body text needs 4.5:1 and control borders 3:1.

| Token | Value | Use | Contrast |
|---|---|---|---|
| ink | `#16232B` | Text, footer | 16.0 on white |
| muted | `#55656D` | Secondary text | 6.1 on white |
| primary | `#0E5A50` | Buttons, links, selection | 8.1 with white text |
| mist | `#F2F6F5` | Page background | 7.4 with primary text |
| marigold | `#F4B23C` | Key tag, deal label (ink text) | 8.6 |
| border | `#7C8B92` | Input borders | 3.5 on white |
| success | `#1B6B3A` on `#E6F4EA` | Confirmed | 5.8 |
| warning | `#7A4B00` on `#FFF3D6` | Hold timer, price change | 6.7 |
| danger | `#B3261E` on `#FDECEA` | Errors, cancel | 5.7 |

Status always carries a word or icon as well as colour.

## Type, spacing, shape

- **Bricolage Grotesque** for headings, **Instrument Sans** for everything else; both self-hosted. Prices use tabular figures.
- Sizes: 14, 16, 18, 22, 28, 40, 56 px. Body 16; inputs never smaller than 16, which avoids zoom on iPhone.
- Spacing: 4, 8, 12, 16, 24, 32, 48, 80 px. Content width 1200 px; forms 640 px.
- Radius: 8 px controls, 14 px cards. Shadow only on floating layers.
- Breakpoints: 640, 1024 px. Touch targets at least 44 px.
- Motion: 150-200 ms on state changes; off when the user prefers reduced motion.

## Components

Button, text field, select, date range picker, guest stepper, checkbox, dialog, mobile sheet, toast, inline alert, badge, key tag, skeleton, empty state, pagination, hotel card, room card, price summary, booking stepper, site header and footer.

## Navigation

- Desktop header: logo, Hotels, My bookings, Sign in or account menu.
- Mobile header: logo and menu button opening a sheet with the same links.
- Booking pages 4-7 add a stepper: Room, Guest, Review, Payment. Completed steps are links.

## Shared states

| State | Treatment |
|---|---|
| Loading | Skeleton in the shape of the content; buttons show progress and cannot be pressed twice |
| Empty | What is empty, why, and one action |
| Field error | Text under the field, linked for screen readers; focus moves to the first error |
| Page error | Plain explanation with Try again; entered data kept |
| Success | Toast for small saves; the confirmation page for bookings |

## The 10 pages

| Page | Desktop | Mobile | Particular states |
|---|---|---|---|
| 1 Home | Full-width city image with search bar; destinations; featured hotels; current deals | Stacked search card; horizontal rows | Search errors inline |
| 2 Search results | Editable search summary; filters left (price, stars, score, facilities, free cancellation); sort; hotel cards | Filter and Sort open sheets; one column | No match: names filters to clear. No availability: suggests other dates |
| 3 Hotel details | Image gallery; description, facilities, reviews left; sticky dates and price right | Swipe gallery; sticky bottom bar with price | Sold out for dates; no dates chosen |
| 4 Room selection | Room rows with image, beds, size; rates side by side; quantity; running total right | Room cards with rates stacked; bottom total bar | "2 left" only when true; too small for party |
| 5 Guest information | Form left, stay summary right | Collapsible summary above form | Sign-in dialog; prefilled notice |
| 6 Booking review | Stay, guest and policy blocks with Edit links; itemised price; terms | Single column, sticky button | Price changed; room gone |
| 7 Payment | "Simulated payment" notice; test-card picker and form; summary; hold timer | Single column | Processing, declined, hold expired |
| 8 Confirmation | Reference on large key tag; stay details; copy reference; print; link to My bookings | Same order | Cancelled booking reopened |
| 9 My bookings | Tabs: Upcoming, Past, Cancelled; booking rows; View details reopens page 8; cancel dialog with refund shown | Cards with stacked buttons | Signed out; each tab empty |
| 10 Profile | Personal details; password; sign out | Single column | Unsaved changes; saved; wrong password |

## Accessibility target

WCAG 2.2 AA: full keyboard use, visible focus, labelled controls, focus kept inside dialogs, alt text, usable at 200% zoom.

## Hotel images

Decision (2026-12-27): no Pexels. Proposed instead: original illustrations made for this project, one consistent style, with a distinct set per hotel and room type. They live in `public/images/`, so real photos supplied later can replace them without code changes.
