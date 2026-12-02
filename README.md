# Best Community Service — working prototype

A clickable React + Vite build of the BCS website, based on the team's Figma prototype (look and layout) and the SE 3290 scope statement / WBS (what's in scope). Everything runs in the browser with **fake demo data and mock services**: there is no server, database, real login, real payment or real email/SMS.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (open with: npm run preview)
npm run check      # lint + build + all end-to-end tests (first time: npx playwright install chromium)
```

Requires Node 18+.

## Docs

- `docs/scope.md`: scope summary, approved decisions, deviations and items that are estimated only.
- `docs/plan.md`: work packages, milestones, stack and definition of done.
- `docs/traceability.md`: requirement → WBS → screen → test → status.
- `docs/acceptance-walkthrough.md`: script for the customer demo.
- `docs/source/`: unchanged copies of the scope and narrative PDFs.

Tests live in `tests/`, grouped by milestone (M1–M4). Every use case has one success test and one alternate test.

## Demo accounts

All demo accounts use the password **demo1234**. They're also listed on the sign-in page; click one to fill it in.

| Role | Email | Lands on |
|---|---|---|
| Client | client@bcs.demo | My account (bookings, rides, home care, invoices) |
| Donor | donor@bcs.demo | My account → Donation history |
| Volunteer | volunteer@bcs.demo | My account → My assignments |
| Staff | staff@bcs.demo | Staff tools |
| Admin | admin@bcs.demo | Administration (plus Staff tools) |

Guests can browse, book and donate without an account.

## Test cards (mock checkout)

- `4242 4242 4242 4242`: any future expiry and any 3-digit code are **approved**.
- `4000 0000 0000 0002`: always **declined**. Use it to show the alternate scenario.

Any other 16-digit number passes the format check and is approved.

## What's real and what's mocked

**Real.** These work in the browser:
- Navigation, forms and inline validation.
- Availability rules:
  - room time conflicts;
  - equipment stock;
  - class capacity and waitlist;
  - shuttle seats, with full runs blocked;
  - caregiver double-booking;
  - catering lead time of 3 days (a demo value).
- Price totals, from one shared fee table.
- Search.
- Status changes.
- Staff and admin actions.

**Mocked:**
- **Sign-in:** demo accounts held in memory.
- **Payments:** a fake card form with a 0.9-second "processing" delay.
- **Emails, texts and reminders:** shown on screen only; nothing is sent.
- **Volunteer screening:** staff approve or reject by hand.
- **Visit notes and ride status history:** come from the seeded demo data.

Every mocked feature shows a yellow **Mock** badge.

Data is kept in the browser's localStorage, so a refresh keeps your demo. **Reset demo data** in the footer restores the starting state. All dates are relative to today, so the demo never shows past dates.

## Decisions from the team's answers

- **Coded site vs. Figma:** separate deliverables. Figma is the visual model.
- **Bookings:** instant. Clients pick their own caregiver.
- **Equipment and catering:** add-ons to a room booking (or the Event package) only.
- **Venues:** each room shows suggested events on its details page.
- **Ride fares:** paid online through the mock checkout.
- **Packages:**
  - From Figma: Room + Shuttle and Classes + Shuttle.
  - From WBS 5.1: Event (venue + equipment + catering).
  - From WBS 5.2: Care + Transport.
- **Volunteer sign-up:** role-specific forms only (teach, drive, care).
- **Roles:** client, donor, volunteer, staff, admin (WBS 6.1.2). Staff and admin get their own screens.
- **Spanish:** out of scope.
- **Mobile:** a basic responsive layout for tablets and phones, with a Menu button on narrow screens.
- **Hosting:** none; demo locally.

## Added beyond the Figma frames

**Accounts and navigation**
- Site search and a public fee schedule, with Free/Fee labels on every service.
- General sign-in, registration and password reset (mocked).
- My account, with these tabs:
  - bookings, with cancel;
  - ride status;
  - home care visits and notes;
  - invoices and refund requests;
  - reminders;
  - volunteer assignments and applications.

**Service flows**
- Rooms: event type selection, date-conflict state and equipment stock.
- Classes: full-class waitlist and checkout for paid classes.
- Home care: a care service catalog.
- Rides: a "Ride now" option and a shuttle return trip.

**Donations**
- Monthly (recurring) gifts, with cancel.
- Tax-deductible wording on receipts.
- A donation history empty state.

**Packages:** the Event and Care + Transport packages.

**Staff tools**
- Schedule.
- Volunteer applications (approve or reject).
- Assignments.
- Ride status.
- Equipment check-out and return.
- Refund decisions.

**Admin**
- Users and roles: add, change role, deactivate.
- Editable prices.
- Reports.
- Donation records.

**States across the site:** error, validation, payment-declined, loading and empty states, plus a crash fallback page.

**Keyboard access:**
- a skip link;
- visible focus outlines;
- focus stays inside popups;
- an arrow-key calendar;
- focus moves to the first error after a failed submit.

## Fixed from the Figma wireframe

- **Placeholder text:** Lorem ipsum and placeholder text were replaced with real copy.
- **Classes + Shuttle:** the confirmation now matches what was booked.
- **Dates:** follow today's date.
- **Buttons:** every one now works.
- **Field borders:** darkened to meet the WCAG 3:1 contrast rule.

## Project layout

```
src/
  data/seed.js        demo data (rooms, classes, caregivers, users, bookings, fees)
  store.jsx           in-browser "backend": state + actions + mock services
  lib/util.js         dates, money, validation, mock card charge
  lib/availability.js conflict and capacity rules
  ui/                 shared components (Card, DetailRow, Field, Choice, Calendar, Modal…) and Layout
  pages/              one file per area: Home, Auth, Rooms, Classes, Transport, Care, Volunteer,
                      Donations, Packages, Checkout (+ confirmation, receipt), Account, Staff (+ Admin)
```

Every service builds a "draft" and hands it to the shared checkout (`pages/Checkout.jsx`). That keeps payment, confirmation and receipts the same everywhere.
