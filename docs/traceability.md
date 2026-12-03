# Requirement → test traceability

**IDs:**
- **Need n:** the Needs list (scope p2).
- **Req n:** the Requirements list (p3).
- **SC:** Success and Acceptance Criteria (p4).
- **WBS:** the WBS dictionary (p14–29).
- **P-nn (proposed):** behavior the build added that isn't in either document.

**Test names** match `tests/*.spec.js`. Run them all with `npm run check`.

**Status values:**
- **Built + tested:** working, with at least one automated test.
- **Built (mock):** working, but faked, and shows a Mock badge.
- **Estimated only:** not built (see `scope.md`).
- **Not built (decision):** left out because of a team decision.

| Requirement | WBS | Screen / route | Expected behavior | Test(s) | Status |
|---|---|---|---|---|---|
| Req 1, Need 1, SC 2 | 6.2.1 | `/` | Services by category with descriptions and Free/Fee labels; every service in ≤3 clicks | P1 every service is reachable from Home | Built + tested |
| Req 1 (search) | 6.2.2 | `/search` | Keyword search across services, rooms, classes and add-ons; empty state | P3 search finds a class; no-match shows an empty state | Built + tested |
| Need 1 | 4.2.1 | `/fees` | One fee table used on every screen | P3 fee changed by admin shows on the fee schedule | Built + tested |
| SC 3 | 6.3.1 | all forms | Required fields checked, inline errors, focus goes to the first error | P2 alternate…; K7 failed submit moves focus to the first invalid field | Built + tested |
| Need 4 | 6.3.2 | every calendar | Past and unavailable dates can't be chosen | K5 calendar is one Tab stop…; P6 alternate… | Built + tested |
| Req 2 | 1.1.1 | `/rooms` | 4 rooms with capacity, price and suggested events; guest filter; empty state | P2 success…; manual check: filter for 100 guests | Built + tested (no photos; see scope) |
| Req 2, Need 4 | 1.1.2 | `/rooms/:id` | Time conflicts blocked | P2 alternate: conflicting time is blocked… | Built + tested |
| Req 2 | 1.1.3 | `/rooms/:id` | Suggested events shown and chosen (D4) | P2 success… | Built + tested |
| Req 8 | 1.1.4, 6.4.1 | `/checkout` | Mock card payment; card 4000…0002 is declined | P2 success…; P2 alternate… | Built (mock) |
| Need 5 | 6.5.1 | `/confirmation/:ref` | Reference number and the chosen details; "email sent" message | P2 success… and every flow's success test | Built (mock email) |
| Need 1 | 6.4.2 | `/receipt/:ref` | Receipt built from the real transaction; Print/Save | P2 success… | Built + tested |
| Req 3 | 1.2.1, 1.2.2 | `/rooms/:id/addons` | Equipment add-ons with stock limits (D3) | P4 success…; P4 alternate… | Built + tested |
| Req 3 | 1.3.1–1.3.3 | add-ons, menu popup | Menu, quantities, dietary notes, 3-day lead time | P4 success…; P4 alternate… | Built + tested |
| P-01 (proposed) | — | add-ons | Cleaning add-on | P2 success… (total includes $20) | Built + tested |
| Req 4 | 1.4.1, 1.4.2 | `/classes` | Catalog with price, time, location, places left; date and topic filters | P5 success… | Built + tested |
| Req 4 | 1.4.3 | `/classes/:id` | Enrolling uses up a place; a full class offers the waitlist; paid classes go to checkout | P5 success…; P5 alternate… | Built + tested |
| Req 5 | 2.1.1 | `/care` | Care service catalog with price and accessibility notes | P7 success… | Built + tested |
| Req 5 | 2.1.2 | `/care/request` | Date, time, tasks, address, needs | P7 success…; P7 alternate… | Built + tested |
| Need 3 | 2.1.3 | `/care/caregiver` | Client picks a free caregiver; double-booking blocked (D2) | P7 alternate: a caregiver who is already booked cannot be chosen | Built + tested |
| Req 5 | 2.1.4 | `/account?tab=care` | Family sees visits and notes | P11 donor does not see volunteer sections; family sees visit notes… | Built (mock notes); recording notes estimated only |
| Req 6 | 2.2.1 | `/transport/ride` | Ride now or scheduled; pickup, destination, passengers, accessibility | P6 success…; P6 alternate… | Built + tested |
| P-02 (proposed) | 2.2 | `/transport/shuttle` | Free timetable; full runs blocked; return trip | P6 alternate… | Built + tested |
| Req 6 | 2.2.3 | `/account?tab=rides`, `/staff?tab=rides` | Status Requested → Confirmed → Completed / Canceled; cancel | P11 … ride status | Built (mock history) |
| Req 6 | 2.2.2 | — | Driver and vehicle assignment | — | Estimated only |
| Req 9, Need 3 | 3.2.1 | `/volunteer/teach`, `/volunteer/drive`, `/volunteer/care` | Role forms with screening consent; pending review (D7) | P10 success + alternate… | Built (mock screening) |
| Need 3 | 3.2.2 | `/account?tab=assignments`, `/staff?tab=assign` | Staff assign; volunteer sees the assignment | P12 staff approve an application, assign a volunteer… | Built + tested |
| Need 7 | 3.1, 3.2.3, 3.3.1 | — | Staff profiles and shifts, volunteer hours, pending-items summary | — | Estimated only |
| Need 2, Req 7 | 4.1.2 | `/donate`, `/donate/amount?mode=anon` | Anonymous gift: amount and payment only | P8 success: anonymous gift with tax receipt | Built + tested |
| Req 8 | 4.1.1 | `/donate/amount` | Known donor, one-time or monthly | P8 alternate… donor gives monthly | Built + tested |
| P-03 (proposed) | 4.1 | `/donate/amount` | Amount must be at least $1 | P8 alternate… | Built + tested |
| Need 2 | 4.1.3 | `/donate/history`, `/receipt/:ref` | History, year filter, tax receipt, empty state | P8 alternate…; P15 a brand-new account shows empty states… | Built + tested |
| Need 1 | 4.2.2 | `/account?tab=invoices` | Invoices for paid bookings | P11 client cancels a paid booking… | Built + tested |
| P-08 (proposed) | 4.2.3 | account, `/staff?tab=refunds` | Cancel → refund requested → staff approve or deny | P11 client cancels a paid booking and a refund is requested; staff approve it | Built (mock refund) |
| — | 5.1.1, 5.1.2 | `/packages/event` | Venue + equipment + catering in one checkout (D6) | P9 success: event package…; P9 alternate: event package rejects a venue conflict | Built + tested |
| — | 5.2.1, 5.2.2 | `/packages/care-transport` | Visit + linked ride; pickup times suggested inside the visit | P9 success: care-transport package… | Built + tested |
| P-04 (proposed) | 5.x | `/packages/room-shuttle`, `/packages/classes-shuttle` | Figma packages | P9 success: room-shuttle…; P9 success: classes-shuttle… | Built + tested |
| Req 7, SC 2 | 6.1.1 | `/signin`, `/register`, `/forgot` | Mock sign-in, register, reset; wrong password refused | P11 each demo account lands…; P11 alternate… | Built (mock) |
| Req 7, Req 11 | 6.1.2 | `/account`, `/staff`, `/admin` | Each role sees only its own information (D8) | P11 alternate… client-in-admin…; P11 donor does not see volunteer sections… | Built + tested |
| Need 5 | 6.5.2 | checkout, `/account?tab=reminders` | Reminder opt-in (nothing sent) | P16 every mocked feature shows a Mock badge | Built (mock) |
| Need 7 | 3.3.2 | `/admin?tab=reports` | Totals by service; donations | P13 admin reports render and totals match records | Built + tested (filters and export estimated only) |
| — | 6.1.2 | `/admin?tab=users`, `/admin?tab=fees` | Change roles, add and deactivate users, edit prices | P3 fee changed by admin… | Built + tested |
| Need 6 (accessibility) | 6.3 | all | Skip link, focus rings, focus trap, keyboard calendar, keyboard-only journey, 3:1 borders | K1–K7 | Built + tested |
| Need 6, Req 10 (mobile) | 6.3.3 | all | Tablet and phone layouts (D10) | P17 no sideways scrolling…; P17 menu button… | Built + tested |
| SC 3 | 6.3.3 | not-found pages, empty lists, crash fallback | No blank screens | P15 bad links show a not-found message…; P15 a brand-new account shows empty states… | Built + tested |
| Need 6 (Spanish) | — | — | English/Spanish toggle | — | Not built (D9) |
| Req 10 (hosting) | 6.6, 7.5.1 | — | Public hosting | — | Not built (D11) |
