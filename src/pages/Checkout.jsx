// Shared review & payment, confirmation and receipt screens. Every service flow builds a
// "draft" and hands it to this checkout, so all fee-based services pay online (Need 1, Req 8).
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store.jsx';
import {
  DECLINE_CARD, TEST_CARD, fmtDate, fmtTime, formatCardNumber, formatExpiry, isEmail, isPhone, mockCharge, money, required, usd, validateCard, focusFirstError,
} from '../lib/util.js';
import {
  Alert, Button, Card, Check, Columns, ConfirmNotice, DetailRow, Divider, Empty, Field, Note, Page, PageActions, Pill, StatusPill, Mock } from '../ui/ui.jsx';

export function OrderSummary({ title, tag, date, start, timeLabel, items, total, footnote }) {
  return (
    <Card summary title={title}>
      {tag && <span><Pill>{tag}</Pill></span>}
      {date && <p>{fmtDate(date)}{start != null && <><br />{timeLabel || fmtTime(start)}</>}</p>}
      <Divider />
      {items.map((it) => <DetailRow key={it.label} label={it.label} value={money(it.amount)} />)}
      <Divider />
      <DetailRow total label="Total" value={total === 0 ? 'Free' : usd(total)} />
      {footnote && <p className="small">{footnote}</p>}
    </Card>
  );
}

export function Checkout() {
  const { state, user, createBooking } = useStore();
  const draft = state.draft;
  const navigate = useNavigate();
  const [contact, setContact] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [card, setCard] = useState({ name: user?.name || '', number: '', expiry: '', cvc: '' });
  const [reminder, setReminder] = useState({ on: false, channel: 'Email', timing: '1 day before' });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [paying, setPaying] = useState(false);
  const [declined, setDeclined] = useState('');

  if (!draft)
    return (
      <Page crumbs={[['Checkout']]} title="Nothing to check out">
        <Empty action={<Button primary to="/">Return to services</Button>}>Your selection has expired or was already completed.</Empty>
      </Page>
    );

  const paid = draft.total > 0;
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!required(contact.name)) errs.name = 'Enter your full name.';
    if (!isEmail(contact.email)) errs.email = 'Enter a valid email address.';
    if (!isPhone(contact.phone)) errs.phone = 'Enter a 10-digit phone number.';
    if (paid) Object.assign(errs, validateCard(card));
    if (!terms) errs.terms = 'Please accept the terms to continue.';
    setErrors(errs);
    setDeclined('');
    if (Object.keys(errs).length) return focusFirstError();
    let payment = null;
    if (paid) {
      setPaying(true);
      const res = await mockCharge(card, draft.total);
      setPaying(false);
      if (!res.ok) return setDeclined(res.message);
      payment = { last4: res.last4 };
    }
    const ref = createBooking({ draft, contact, payment, reminder: reminder.on ? reminder : null });
    navigate(`/confirmation/${ref}`);
  };
  const setC = (k) => (e) => setContact({ ...contact, [k]: e.target.value });

  return (
    <Page crumbs={draft.crumbs} progress={draft.progress} title={draft.reviewTitle || 'Review & confirm'} intro="Check the details below. Nothing is booked until you confirm.">
      <form onSubmit={submit} noValidate>
        <Columns
          aside={
            <>
              <OrderSummary title={draft.summaryTitle || 'Your order'} tag={draft.title} date={draft.date} start={draft.start} timeLabel={draft.timeLabel} items={draft.items} total={draft.total}
                footnote={paid ? 'Paid online at checkout. No additional service fees.' : 'No payment needed.'} />
              <Note>Need to change something? Use Back — your choices are kept.</Note>
            </>
          }
        >
          <Card title="Your selection">
            <span><Pill>{draft.title}</Pill></span>
            {draft.rows.map(([l, v]) => <DetailRow key={l} label={l} value={v} />)}
          </Card>
          <Card title="Contact details">
            <div className="form-row">
              <Field label="Full name" value={contact.name} onChange={setC('name')} error={errors.name} autoComplete="name" />
              <Field label="Phone" type="tel" value={contact.phone} onChange={setC('phone')} error={errors.phone} autoComplete="tel" />
            </div>
            <Field label="Email for confirmation" type="email" value={contact.email} onChange={setC('email')} error={errors.email} autoComplete="email" />
            {!user && <p className="small">Have an account? <Link to="/signin?next=/checkout">Sign in</Link> to keep this booking in My account.</p>}
          </Card>
          {paid && (
            <Card title="Payment" actions={<Mock what="No card is charged; no payment gateway" />}>
              <div className="row"><Pill>Card</Pill><span className="small">Demo checkout — no real charge. Test card {TEST_CARD}; {formatCardNumber(DECLINE_CARD)} always declines.</span></div>
              {declined && <Alert>{declined}</Alert>}
              <Field label="Name on card" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} error={errors.cardName} autoComplete="cc-name" />
              <Field label="Card number" inputMode="numeric" value={card.number} onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })} error={errors.cardNumber} autoComplete="cc-number" placeholder="1234 1234 1234 1234" />
              <div className="form-row">
                <Field label="Expiry" inputMode="numeric" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} error={errors.cardExpiry} autoComplete="cc-exp" placeholder="MM / YY" />
                <Field label="Security code" inputMode="numeric" maxLength={4} value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '') })} error={errors.cardCvc} autoComplete="cc-csc" placeholder="123" />
              </div>
            </Card>
          )}
          {draft.date && (
            <Card title="Reminders" actions={<Mock what="No email or text message is sent" />}>
              <Check checked={reminder.on} onChange={(on) => setReminder({ ...reminder, on })}>Send me a reminder before this {draft.noun || 'booking'}.</Check>
              {reminder.on && (
                <div className="form-row">
                  <Field as="select" label="Send by" value={reminder.channel} onChange={(e) => setReminder({ ...reminder, channel: e.target.value })}>
                    <option>Email</option><option>Text message</option><option>Email and text</option>
                  </Field>
                  <Field as="select" label="When" value={reminder.timing} onChange={(e) => setReminder({ ...reminder, timing: e.target.value })}>
                    <option>1 day before</option><option>2 hours before</option><option>1 day and 2 hours before</option>
                  </Field>
                </div>
              )}
            </Card>
          )}
          <Check checked={terms} onChange={setTerms} error={errors.terms}>
            I agree to the BCS terms. {draft.terms || 'Paid bookings can be canceled from My account for a refund request.'}
          </Check>
          <PageActions>
            <Button to={draft.back}>{draft.backLabel || 'Back'}</Button>
            <button type="submit" className="btn btn--primary" disabled={paying} aria-busy={paying}>
              {paying ? <><span className="spinner" /> Processing payment…</> : paid ? `Pay ${usd(draft.total)} & confirm` : draft.freeLabel || 'Confirm reservation'}
            </button>
          </PageActions>
        </Columns>
      </form>
    </Page>
  );
}

const CONFIRM_COPY = {
  room: ['Your room is reserved', 'reservation'],
  class: ['Your place is reserved', 'enrollment'],
  waitlist: ['You’re on the waitlist', 'waitlist spot'],
  ride: ['Your ride is reserved', 'ride'],
  shuttle: ['Your shuttle seat is reserved', 'shuttle seat'],
  care: ['Your home care visit is confirmed', 'visit'],
  package: ['Your package is reserved', 'package'],
};

export function Confirmation() {
  const { ref } = useParams();
  const { state, user } = useStore();
  const b = state.bookings.find((x) => x.ref === ref);
  if (!b) return <Page title="Booking not found"><Button to="/">Return to services</Button></Page>;
  const [title] = CONFIRM_COPY[b.type] || ['You’re all set'];
  const waitlisted = b.status === 'Waitlisted';
  return (
    <Page crumbs={[['Confirmation']]} title="Confirmation" intro={`Reference ${b.ref}. Keep it for your records.`}>
      <ConfirmNotice title={title} pending={waitlisted}>
        {waitlisted
          ? 'We’ll email you as soon as a place opens up. You won’t be charged unless you accept the place.'
          : `A confirmation has been sent to ${b.contact?.email || 'your email'}. `}
        {!waitlisted && <Mock what="No email is actually sent" />}
      </ConfirmNotice>
      <Columns
        aside={
          <>
            <OrderSummary title="Payment summary" tag={b.title} items={b.items} total={b.total}
              footnote={b.payment ? `Paid · card ending ${b.payment.last4}` : 'No payment taken.'} />
            {b.reminder && <Note>Reminder set: {b.reminder.channel.toLowerCase()} {b.reminder.timing}.</Note>}
          </>
        }
      >
        <Card title={b.title}>
          <span><StatusPill status={b.status} /></span>
          <DetailRow label="Reference" value={b.ref} />
          <DetailRow label="Date" value={fmtDate(b.date)} />
          {b.start != null && <DetailRow label="Time" value={b.meta?.timeLabel || fmtTime(b.start)} />}
          {b.rows.map(([l, v]) => <DetailRow key={l} label={l} value={v} />)}
          <DetailRow label="Contact" value={`${b.contact?.name} · ${b.contact?.phone}`} />
        </Card>
        {b.next?.length > 0 && (
          <Card title="Before you arrive">
            {b.next.map((n) => <p key={n}>{n}</p>)}
          </Card>
        )}
        <PageActions>
          <div className="row">
            <Button to="/">Return to services</Button>
            {user && <Button to="/account">View in My account</Button>}
          </div>
          {b.total > 0 && <Button primary to={`/receipt/${b.ref}`}>Download receipt</Button>}
        </PageActions>
      </Columns>
    </Page>
  );
}

/** Receipt for a booking or a donation (WBS 6.4.2, 4.1.3). "Save" uses the browser's print-to-PDF. */
export function Receipt() {
  const { ref } = useParams();
  const { state } = useStore();
  const b = state.bookings.find((x) => x.ref === ref);
  const d = state.donations.find((x) => x.ref === ref);
  if (!b && !d) return <Page title="Receipt not found"><Button to="/">Return to services</Button></Page>;
  const items = b ? b.items : [{ label: `Donation · ${d.fund}`, amount: d.amount }];
  const total = b ? b.total : d.amount;
  const date = b ? b.createdAt : d.date;
  const last4 = b ? b.payment?.last4 : d.last4;
  return (
    <Page crumbs={[['Receipt']]} title="Your receipt" intro={`Receipt for ${ref}`}>
      <Columns
        aside={
          <Card title="Keep your reference">
            <p>Quote <strong>{ref}</strong> if you contact us about this {d ? 'gift' : 'booking'}.</p>
            <p className="small">Questions? Call (515) 555-0100 or email hello@bcs.demo.</p>
          </Card>
        }
      >
        <Card title="Best Community Service">
          <span><Pill kind="free">{b?.refund === 'Approved' ? 'Refunded' : 'Paid'}</Pill></span>
          <DetailRow label="Receipt number" value={ref.replace('BCS-', 'BCS-RC')} />
          <DetailRow label="Date paid" value={fmtDate(date)} />
          <DetailRow label="Paid with" value={last4 ? `Card ending ${last4}` : '—'} />
          <DetailRow label={d ? 'Donor' : 'Billed to'} value={d ? (d.anonymous ? 'Anonymous donor' : d.donorName || 'Registered donor') : b.contact?.name || '—'} />
          {b && <DetailRow label="Service date" value={fmtDate(b.date)} />}
          <Divider />
          {items.map((it) => <DetailRow key={it.label} label={it.label} value={money(it.amount)} />)}
          <Divider />
          <DetailRow total label="Total paid" value={usd(total)} />
          {d && (
            <p className="small">
              Best Community Service is a tax-exempt 501(c)(3) nonprofit (demo EIN 00-0000000). No goods or services were provided in exchange for this
              contribution. Please keep this receipt for your tax records.
            </p>
          )}
          <div className="row no-print">
            <button className="btn btn--primary" onClick={() => window.print()}>Print / Save receipt</button>
          </div>
        </Card>
        <div className="no-print"><Button to="/">Return to services</Button></div>
      </Columns>
    </Page>
  );
}

