# Acceptance walk-through (WBS 7.4.2)

Run this with the customer or instructor. Every use case has one **success** path and one **alternate** path (SC 3).

**Setup**
1. Run `npm run build && npm run preview`.
2. Open the address it prints.
3. Click **Reset demo data** in the footer.

**Logins.** Every demo account uses the password `demo1234`:
- `client@bcs.demo`
- `donor@bcs.demo`
- `volunteer@bcs.demo`
- `staff@bcs.demo`
- `admin@bcs.demo`

**Test cards.** Use any future expiry (e.g. `12/30`) and any 3-digit code.
- `4242 4242 4242 4242`: approved.
- `4000 0000 0000 0002`: declined.

Anything with a yellow **Mock** badge is simulated.

| # | Use case | Success path | Alternate path | ✓ |
|---|---|---|---|---|
| 1 | Browse and search | Home → open each service card. Search "Spanish" | Search "zzzz" → "Nothing matched" | ☐ |
| 2 | Book a room (main journey) | Book a room → Meeting room → pick an event, a date, and 10 guests → add a projector and catering → pay with 4242 → confirmation → Download receipt | Community hall, 9 days from today, 5 PM → "Already booked". At checkout, card 4000…0002 → "Payment declined" | ☐ |
| 3 | Room add-ons | Catering menu → Apply; equipment changes the total | A date less than 3 days away → catering is blocked. Hall 9 days out → projector already booked | ☐ |
| 4 | Enroll in a class | Everyday Spanish → Reserve free place → confirmation; places left drops by 1 | Knitting circle is full → Join waitlist. Arts & crafts asks for payment | ☐ |
| 5 | Request a ride | On-demand ride → Schedule ahead → route, 2 riders → $8 → pay | Submit with no destination → error. Shuttle tomorrow at 12 PM → Full, can't be selected | ☐ |
| 6 | Home care | Request a visit → Companionship → pick a caregiver → pay → confirmation lists the services | Jordan Lee, 5 days out, 2 PM → shown as unavailable | ☐ |
| 7 | Donate | Donations → Continue anonymously → $50 → receipt with tax wording | Monthly while anonymous → blocked. Sign in as donor → $100 monthly → history shows it; filter by last year | ☐ |
| 8 | Packages | Each of the 4 packages → one checkout → one confirmation | Event package, Community hall 9 days out at 4 PM → conflict | ☐ |
| 9 | Volunteer | Volunteer → Teach → fill in the form → Submit → "Pending review" | Submit empty → errors, and focus moves to the first field | ☐ |
| 10 | Accounts | Sign in as each demo user → each lands on its own page | Wrong password → error. Client opens `#/admin` → "Staff only" | ☐ |
| 11 | Cancel and refund | Client → My account → Cancel a paid booking → "Refund requested" → Staff → Refunds → Approve | Staff → Deny instead → the invoice shows "Denied" | ☐ |
| 12 | Volunteer assignments | Staff → Applications → Approve → Assignments → assign Sam Patel → sign in as the volunteer → it's listed | Assign with empty fields → error | ☐ |
| 13 | Admin | Admin → Services & fees → ride $5 → Fees page shows $5 | Deactivate a user → that user can't sign in | ☐ |
| 14 | Keyboard only | Complete use case 2 with Tab, arrow keys, Enter and Space only | Open the catering popup → Tab stays inside it; Escape closes it | ☐ |
| 15 | Phone | Narrow the browser to phone width → Menu button → book a room | No sideways scrolling on any screen | ☐ |

**Signed off by:** ____________ · **Date:** ____________
