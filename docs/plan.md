# Build and test plan (approved Dec 2, 2026)

**Milestones (proposed, no dates).** The scope PDF has no schedule. The team sets the dates, working back from the final presentation.
- **M1: Foundation and main journey.** WBS 6.2, 6.3, 6.4, 1.1, 7.4.1.
- **M2: All service flows.** WBS 1.2–1.4, 2.1, 2.2, 3.2.1, 4.1, 5.1, 5.2.
- **M3: Accounts, staff and admin.** WBS 6.1, 3.2.2, 4.2.
- **M4: Quality and acceptance.** Keyboard access, error and empty states, Mock labels, mobile, docs, WBS 7.4.2.

**Main user journey:** Home → Rooms → room details (date and time) → add-ons → checkout → confirmation → receipt → My account.

## Work packages

| # | Package | WBS ID | Milestone | Deliverable | Acceptance check | Status |
|---|---|---|---|---|---|---|
| P0 | Checks setup | 7.4.1 | M1 | Playwright, `npm run check`, git repository | `npm run check` passes; every test starts from clean data | Done |
| P1 | Shared layout and components | 6.2.1, 6.3.1–6.3.3 | M1 | Layout, form components, one shared calendar | Every service reachable from Home in ≤3 clicks | Done |
| P2 | Main journey (room → receipt) | 1.1.1–1.1.4, 4.2.2, 6.4.1 (mock), 6.4.2, 6.5.1 | M1 | Room flow, checkout, confirmation, receipt | **Success:** card 4242 → reference number → receipt → My account. **Alternate:** clashing time; card 4000…0002 declined | Done |
| P3 | Search and fee schedule | 6.2.2, 4.2.1 | M1 | `/search`, `/fees`, Free/Fee labels | A fee changed by an admin shows on `/fees` | Done |
| P4 | Room add-ons | 1.2.1, 1.2.2, 1.3.1–1.3.3 | M2 | Add-ons step and menu popup | Totals are correct; stock and lead time are enforced | Done |
| P5 | Classes | 1.4.1–1.4.3 | M2 | Catalog, enrollment, waitlist | A full class offers the waitlist | Done |
| P6 | Transport | 2.2.1, 2.2.3 | M2 | Ride now or later, shuttle timetable | A full shuttle run is blocked | Done |
| P7 | Home care | 2.1.1–2.1.3 | M2 | Care catalog, request form, caregiver choice | A caregiver who is already booked can't be chosen | Done (2.1.4 estimated only) |
| P8 | Donations | 4.1.1–4.1.3 | M2 | Anonymous, signed-in and monthly gifts; history; tax receipt | Anonymous receipt shows no name; empty history state | Done |
| P9 | Packages | 5.1.x, 5.2.x | M2 | Four packages | One payment and one combined confirmation | Done |
| P10 | Volunteer sign-up | 3.2.1 | M2 | Teach, drive and care forms | Missing consent is blocked | Done |
| P11 | Accounts and roles | 6.1.1, 6.1.2, 6.5.2, 4.2.3 | M3 | Sign-in, account tabs, refund requests | A client can't open admin pages | Done |
| P12 | Staff tools | 3.2.2, 1.2.3, 2.2.3, 4.2.3 | M3 | Approvals, assignments, rides, equipment, refunds | Approve → assign → the volunteer sees the assignment | Done |
| P13 | Admin | 3.3.1, 3.3.2, 6.1.2 | M3 | Users, prices, reports, donation records | Report totals match the records | Done (filters and export estimated only) |
| P14 | Keyboard access | Need 6 | M4 | Keyboard fixes K1–K7 | The K1–K7 tests pass, including the keyboard-only journey | Done |
| P15 | Empty and error states | 6.3.3, SC 3 | M4 | Crash fallback page, not-found pages, empty lists | Broken links and empty lists show a message | Done |
| P16 | "Mock" labels | 6.1.1, 6.4.1, 6.5.x, 3.2.1, 4.2.3 | M4 | `Mock` badge component | Badge is visible on every mocked screen | Done |
| P17 | Mobile layout (basic) | Need 6, Req 10 | M4 | Tablet and phone breakpoints, Menu button | No sideways scrolling at 390 px; booking can be completed on a phone | Done |
| P18 | `docs/` | 7.2.1, 7.3.1, 7.4.1 | M4 | `scope.md`, `plan.md`, `traceability.md` | Every requirement has a test or is marked estimated only | Done |
| P19 | Hosting | 7.5.1 | M4 | — | — | Not doing (D11) |
| P20 | Acceptance walk-through | 7.4.2 | M4 | `docs/acceptance-walkthrough.md` | The team runs it from reset demo data | Done (team to run it) |

## Stack

**React 18 + Vite 5 + react-router-dom 6 (HashRouter).** Small and fast. With HashRouter and `base: './'`, the built site runs from any folder or static host without server rules.

- **Lint:** ESLint 9.
- **End-to-end tests:** Playwright 1.63, Chromium.
- **Unit tests:** none. The rules are covered by the alternate-path tests.

```bash
npm install
npx playwright install chromium   # first time only
npm run dev                        # develop at http://localhost:5173
npm run check                      # lint + build + all end-to-end tests
```

## Hosting

None (D11). Demo with `npm run build && npm run preview`, or hand in the `dist/` folder.

If a review link is ever wanted:
- **GitHub Pages:** free, needs a public repository.
- **Cloudflare Pages:** free, no GitHub; upload `dist/`.

Either one needs team approval first.

## Definition of done

**A work package is done when:**
1. `npm run lint` shows 0 errors and no new warnings.
2. `npm run build` succeeds.
3. `npm run test:e2e` passes, including one success test and one alternate test for each use case in the package.
4. Its acceptance check passes from reset demo data.
5. Every screen it touches passes the keyboard checks, has empty and error states, and shows a Mock badge on anything mocked.
6. It uses fake data only: no real network calls, logins, payments or messages, and no secrets in the code.
7. Its row in `traceability.md` is updated.
8. A teammate has reviewed it, and it is committed.

**The project is done when:**
- every user-facing WBS level-3 item is built and tested, or marked "estimated only";
- the acceptance walk-through passes;
- the README and `docs/` match the build.
