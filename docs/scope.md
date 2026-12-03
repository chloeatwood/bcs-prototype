# Scope summary: Best Community Service prototype

The original documents in `docs/source/` are **unchanged copies** and remain the authority:
- `SE_3290_-_Project_Scope.pdf`: the scope statement, WBS and WBS dictionary.
- `Main_Project_SE_3290_Narrative_2.pdf`: the customer narrative.

This page summarizes them and records the decisions the team made when the documents, the Figma prototype and the coded build disagreed.

## What the prototype covers

- A clickable website for BCS. Guests and members can:
  - browse and search services;
  - book rooms (with catering, cleaning and equipment add-ons), classes, rides, the shuttle, home care and packages;
  - donate (anonymously or with an account, one-time or monthly);
  - apply to volunteer.
- Staff and admin screens for running the service day to day.
- Fake data and mock services only. There is no backend, database, real login, real payment, email/SMS or third-party integration. Scope p4 places these out of scope.

## Approved decisions (Dec 2, 2026)

| # | Decision | Source of conflict |
|---|---|---|
| D1 | The coded site and the Figma prototype are **separate deliverables**. Figma is the visual model for the code. | Scope p2/p4 ("built in Figma") vs. narrative p1 ("build an interactive website") |
| D2 | Bookings are **instant**: no pending/staff-approval step. Clients **pick their caregiver**. | WBS 1.1.4, 2.1.3, 2.2.3 vs. Figma |
| D3 | Equipment and catering are **add-ons only** (to a room booking or the Event package), not standalone services. | Req 3, WBS 1.2/1.3 vs. Figma |
| D4 | Venues show **suggested events** on their details page, which replaces a separate event-type step. | WBS 1.1.3 |
| D5 | Ride fares are **paid online** through the mock checkout. | Figma "pay the driver" vs. Need 1 / Req 8 |
| D6 | Packages combine Figma and WBS: **Room + Shuttle**, **Classes + Shuttle**, **Event** (5.1) and **Care + Transport** (5.2). | WBS 5.1/5.2 vs. Figma |
| D7 | Volunteer sign-up uses **role-specific forms only** (teach, drive, care). | Req 9 |
| D8 | Roles follow the WBS 6.1.2 outline: **client, donor, volunteer, staff, admin**. Staff and admin get user-facing screens. | Req 11 vs. WBS p8 vs. p26 |
| D9 | **No Spanish.** | Need 6 |
| D10 | **Basic responsive mobile layout**, with no separate Figma phone design. | Need 6, Req 10 |
| D11 | **No hosting.** Demo locally with `npm run preview`, or hand in the build. | Scope p4, Out of Scope 4 |
| D12 | Further back-office screens are **estimated only** (see below). | WBS Section 3 note (p20) |
| D13 | Test tooling: **Playwright only**. | Plan |

## Deviations from the scope (recorded on purpose)

- **Need 6 / Spanish:** not built (D9).
- **Req 3 / standalone equipment and catering:** add-ons only (D3).
- **WBS 1.1.4 / 2.1.3 / 2.2.3:** no staff accept/decline step; bookings are confirmed instantly (D2). Ride status can still move from Confirmed to Completed or Canceled in Staff tools.
- **Req 2 / room photos:** the Figma file has no photos, so room cards show capacity, price, amenities and suggested events instead.
- **Catering lead time:** the documents give no number. The demo uses **3 days**.

## Estimated only (not prototyped)

These WBS items were not built. They count toward the estimate only (D12):
- 2.1.4: caregivers recording visit notes. Notes shown to families are seeded demo data.
- 2.2.2: driver and vehicle assignment.
- 3.1: staff profiles and shift scheduling.
- 3.2.3: volunteer hours tracking.
- 3.3.1 (pending-items summary) and 3.3.2 (report filters and export). The basic reports screen is built.
- 6.4.1: real payment gateway.
- 6.5: real email and SMS delivery.
- 6.6: servers and installation.
- Hosting and deployment.

## Figma wireframe issues fixed in code

- Lorem ipsum and placeholder text were replaced with real copy.
- The Classes + Shuttle confirmation now matches what was booked.
- Dates follow today's date.
- Every button works.
- Input borders were darkened to meet WCAG 1.4.11 (3:1).
