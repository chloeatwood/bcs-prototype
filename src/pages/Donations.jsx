// Donations (WBS 4.1): anonymous or known donors, one-time or monthly, history and tax receipts.
import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { DECLINE_CARD, TEST_CARD, fmtDate, formatCardNumber, formatExpiry, isEmail, mockCharge, usd, validateCard, focusFirstError } from '../lib/util.js';
import {
  Alert, Button, Card, Choice, Columns, ConfirmNotice, DetailRow, Divider, Empty, Field, Note, Page, PageActions, Pill, Mock } from '../ui/ui.jsx';

const FUNDS = [
  ['Where it’s needed most', 'Lets us direct your gift to the most urgent need.'],
  ['Home care', 'Helps neighbors who can’t pay for a caregiver visit.'],
  ['Shuttles & rides', 'Keeps the neighborhood shuttle free for everyone.'],
];
const PRESETS = [25, 50, 75, 100];

export function DonateEntry() {
  const { user } = useStore();
  return (
    <Page crumbs={[['Donations']]} title="Give to your community" intro="Every gift keeps classes, rides and home care within reach. Choose how you’d like to give.">
      {user && <div style={{ marginBottom: 20 }}><Alert kind="ok">Signed in as {user.name}. <Button small to="/donate/amount">Continue as {user.name.split(' ')[0]}</Button></Alert></div>}
      <div className="grid-3">
        <Card title="Donate anonymously"><p>No account, no name on record. Only an email for your receipt.</p><Button primary block to="/donate/amount?mode=anon">Continue anonymously</Button></Card>
        <Card title="Registered donor"><p>Sign in to give and keep every receipt in your donation history.</p><Button primary block to="/signin?context=donor&next=/donate/amount">Sign in to donate</Button></Card>
        <Card title="New donor"><p>Create a donor account to track gifts and set up monthly giving.</p><Button primary block to="/register?role=donor&next=/donate/amount">Create account & continue</Button></Card>
      </div>
      <div style={{ marginTop: 24 }}><Button to="/">Back to services</Button></div>
    </Page>
  );
}

export function DonateAmount() {
  const [params] = useSearchParams();
  const anonMode = params.get('mode') === 'anon';
  const { user, donate } = useStore();
  const navigate = useNavigate();
  const [amount, setAmount] = useState(50);
  const [custom, setCustom] = useState('');
  const [frequency, setFrequency] = useState('one-time');
  const [fund, setFund] = useState(FUNDS[0][0]);
  const [honor, setHonor] = useState('');
  const [receiptEmail, setReceiptEmail] = useState(user?.email || '');
  const [card, setCard] = useState({ name: user?.name || '', number: '', expiry: '', cvc: '' });
  const [errors, setErrors] = useState({});
  const [paying, setPaying] = useState(false);
  const [declined, setDeclined] = useState('');

  if (!anonMode && !user) return <Navigate to="/signin?context=donor&next=/donate/amount" replace />;
  const anonymous = anonMode || !user;
  const value = custom !== '' ? Number(custom) : amount;

  const submit = async (e) => {
    e.preventDefault();
    const errs = { ...validateCard(card) };
    if (!(value >= 1) || !Number.isFinite(value)) errs.amount = 'Enter an amount of at least $1.';
    else if (value > 10000) errs.amount = 'For gifts over $10,000 please call us.';
    if (!isEmail(receiptEmail)) errs.receiptEmail = 'Enter an email for your receipt.';
    if (anonymous && frequency === 'monthly') errs.frequency = 'Monthly gifts need a donor account so you can manage them.';
    setErrors(errs);
    setDeclined('');
    if (Object.keys(errs).length) return focusFirstError();
    setPaying(true);
    const res = await mockCharge(card, value);
    setPaying(false);
    if (!res.ok) return setDeclined(res.message);
    const ref = donate({ amount: Math.round(value * 100) / 100, frequency, fund, honor, receiptEmail, anonymous, donorName: anonymous ? null : user.name, last4: res.last4 });
    navigate(`/donate/thanks/${ref}`);
  };

  return (
    <Page crumbs={[['Donations', '/donate'], ['Amount & payment']]} progress={{ steps: ['Giving option', 'Amount & payment', 'Receipt'], current: 1 }} title="Choose your gift"
      intro={anonymous ? 'You’re giving anonymously. We’ll only use your email to send a receipt.' : `Giving as ${user.name}.`}>
      <form noValidate onSubmit={submit}>
        <Columns
          aside={
            <>
              <Card summary title="Your gift">
                <span><Pill>{anonymous ? 'Anonymous' : user.name}</Pill></span>
                <DetailRow label="Gift" value={value >= 1 ? usd(value) : '—'} />
                <DetailRow label="Frequency" value={frequency === 'monthly' ? 'Monthly' : 'One time'} />
                <DetailRow label="Fund" value={fund} />
                <Divider />
                <DetailRow total label={frequency === 'monthly' ? 'Today' : 'Total'} value={value >= 1 ? usd(value) : '—'} />
                <p className="small">BCS is a 501(c)(3) nonprofit. Gifts are tax-deductible to the extent allowed by law.</p>
              </Card>
              <Note>{frequency === 'monthly' ? 'Your card is charged today and on the same day each month. Cancel any time from your donation history.' : 'You’ll get a receipt by email right away.'}</Note>
            </>
          }
        >
          <Card title="Amount">
            <div className="row">
              {PRESETS.map((p) => (
                <Button key={p} selected={custom === '' && amount === p} aria-pressed={custom === '' && amount === p} onClick={() => { setAmount(p); setCustom(''); }}>
                  {usd(p).replace('.00', '')}{custom === '' && amount === p ? ' · selected' : ''}
                </Button>
              ))}
            </div>
            <div className="form-row">
              <Field label="Other amount (USD)" inputMode="decimal" placeholder="e.g. 40" value={custom} onChange={(e) => setCustom(e.target.value.replace(/[^\d.]/g, ''))} error={errors.amount} />
              <Field as="select" label="Frequency" value={frequency} onChange={(e) => setFrequency(e.target.value)} error={errors.frequency}>
                <option value="one-time">One time</option>
                <option value="monthly">Monthly</option>
              </Field>
            </div>
            {anonymous && <p className="small">Want to give monthly? <a href="#/register?role=donor&next=/donate/amount">Create a donor account</a>.</p>}
          </Card>
          <Card title="Where should it go?">
            {FUNDS.map(([name, desc]) => <Choice key={name} type="radio" name="fund" checked={fund === name} onChange={() => setFund(name)} title={name} desc={desc} />)}
            <Field label="In honor or memory of (optional)" value={honor} onChange={(e) => setHonor(e.target.value)} />
          </Card>
          <Card title="Payment" actions={<Mock what="No card is charged; no payment gateway" />}>
            <div className="row"><Pill>Card</Pill><span className="small">Demo checkout — no real charge. Test card {TEST_CARD}; {formatCardNumber(DECLINE_CARD)} always declines.</span></div>
            {declined && <Alert>{declined}</Alert>}
            <Field label="Name on card" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} error={errors.cardName} />
            <Field label="Card number" inputMode="numeric" value={card.number} onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })} error={errors.cardNumber} placeholder="1234 1234 1234 1234" />
            <div className="form-row">
              <Field label="Expiry" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} error={errors.cardExpiry} placeholder="MM / YY" />
              <Field label="Security code" inputMode="numeric" maxLength={4} value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '') })} error={errors.cardCvc} />
            </div>
            <Field label="Email for your receipt" type="email" value={receiptEmail} onChange={(e) => setReceiptEmail(e.target.value)} error={errors.receiptEmail} />
          </Card>
          <PageActions>
            <Button to="/donate">Back to giving options</Button>
            <button className="btn btn--primary" type="submit" disabled={paying} aria-busy={paying}>
              {paying ? <><span className="spinner" /> Processing…</> : `Donate ${value >= 1 ? usd(value) : ''}${frequency === 'monthly' ? ' monthly' : ''}`}
            </button>
          </PageActions>
        </Columns>
      </form>
    </Page>
  );
}

export function DonateThanks() {
  const { ref } = useParams();
  const { state, user } = useStore();
  const d = state.donations.find((x) => x.ref === ref);
  if (!d) return <Page title="Gift not found"><Button to="/donate">Back to donations</Button></Page>;
  return (
    <Page crumbs={[['Donations', '/donate'], ['Thank you']]} progress={{ steps: ['Giving option', 'Amount & payment', 'Receipt'], current: 2 }} title="Thank you for your gift" intro={`Reference ${d.ref}`}>
      <ConfirmNotice title={`Your ${usd(d.amount)} gift is complete`}>
        A tax receipt has been sent to {d.receiptEmail}. <Mock what="No email is actually sent" />
      </ConfirmNotice>
      <Columns
        aside={
          <Card summary title="What your gift does">
            <p className="small">{usd(d.amount)} covers about {Math.max(1, Math.round(d.amount / 4))} free shuttle seats or {Math.max(1, Math.round((d.amount / 18) * 10) / 10)} hours of home care.</p>
          </Card>
        }
      >
        <Card title="Receipt">
          <span><Pill kind="free">Paid · {d.anonymous ? 'anonymous' : d.donorName}</Pill></span>
          <DetailRow label="Amount" value={usd(d.amount)} />
          <DetailRow label="Frequency" value={d.frequency === 'monthly' ? 'Monthly (next charge in 1 month)' : 'One time'} />
          <DetailRow label="Fund" value={d.fund} />
          {d.honor && <DetailRow label="In honor of" value={d.honor} />}
          <DetailRow label="Date" value={fmtDate(d.date)} />
          <DetailRow label="Paid with" value={`Card ending ${d.last4}`} />
          <p className="small">No goods or services were provided in exchange for this gift. Keep this receipt for your tax records.</p>
        </Card>
        <PageActions>
          <div className="row">
            <Button to="/">Return to services</Button>
            {user && !d.anonymous ? <Button to="/donate/history">View donation history</Button> : !user && <Button to="/signin?context=donor&next=/donate/history">Sign in to view past donations</Button>}
          </div>
          <Button primary to={`/receipt/${d.ref}`}>Download receipt</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}

export function DonationHistory() {
  const { state, user, cancelRecurring, logout } = useStore();
  const navigate = useNavigate();
  const [year, setYear] = useState('All years');
  if (!user) return <Navigate to="/signin?context=donor&next=/donate/history" replace />;
  const mine = state.donations
    .filter((d) => d.userId === user.id && !d.anonymous)
    .sort((a, b) => b.date.localeCompare(a.date) || b.ref.localeCompare(a.ref)); // newest first
  const years = ['All years', ...new Set(mine.map((d) => d.date.slice(0, 4)))];
  const list = mine.filter((d) => year === 'All years' || d.date.startsWith(year));
  const thisYear = String(new Date().getFullYear());
  const sum = (arr) => arr.reduce((s, d) => s + d.amount, 0);
  const monthly = mine.filter((d) => d.frequency === 'monthly');

  return (
    <Page crumbs={[['Donations', '/donate'], ['History']]} title="Your donation history" intro={`Signed in as ${user.name}. Download a receipt for any gift.`}>
      <div className="spread" style={{ marginBottom: 24 }}>
        <span>{mine.length} gift{mine.length === 1 ? '' : 's'} on record</span>
        <div className="row">
          <Button primary to="/donate/amount">Make a donation</Button>
          <Button onClick={() => { logout(); navigate('/donate'); }}>Sign out</Button>
        </div>
      </div>
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <Card title={`Given in ${thisYear}`}><DetailRow total label="Total" value={usd(sum(mine.filter((d) => d.date.startsWith(thisYear))))} /></Card>
        <Card title="Lifetime giving"><DetailRow total label="Total" value={usd(sum(mine))} /></Card>
        <Card title="Monthly gifts">
          {monthly.length === 0 ? <p className="small">No monthly gifts. Choose “Monthly” when you donate.</p> : monthly.map((d) => (
            <div key={d.ref} className="spread small">
              <span>{usd(d.amount)}/month · {d.fund}</span>
              {d.frequency === 'monthly' ? <button className="link-btn" onClick={() => cancelRecurring(d.ref)}>Cancel</button> : null}
            </div>
          ))}
          {mine.some((d) => d.frequency === 'monthly-canceled') && <p className="small">Canceled monthly gifts stay in your history.</p>}
        </Card>
      </div>
      <Card title="Gifts" actions={<Field as="select" label="Year" value={year} onChange={(e) => setYear(e.target.value)}>{years.map((y) => <option key={y}>{y}</option>)}</Field>}>
        {list.length === 0 ? (
          <Empty action={<Button primary to="/donate/amount">Make your first gift</Button>}>No gifts {year === 'All years' ? 'yet' : `in ${year}`}.</Empty>
        ) : (
          <table className="table">
            <thead><tr><th>Date</th><th>Reference</th><th>Fund</th><th>Amount</th><th>Status</th><th>Receipt</th></tr></thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.ref}>
                  <td>{fmtDate(d.date)}</td>
                  <td>{d.ref}{d.frequency !== 'one-time' && <> <Pill kind="muted">{d.frequency === 'monthly' ? 'Monthly' : 'Monthly · canceled'}</Pill></>}</td>
                  <td>{d.fund}</td>
                  <td>{usd(d.amount)}</td>
                  <td><Pill kind="free">{d.status}</Pill></td>
                  <td><Button small to={`/receipt/${d.ref}`}>Download receipt</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <DetailRow total label={year === 'All years' ? 'Total shown' : `Total for ${year}`} value={usd(sum(list))} />
      </Card>
      <div style={{ marginTop: 24 }}><Note>Receipts include the wording you need for tax purposes. Need a year-end summary? Filter by year and print the page.</Note></div>
    </Page>
  );
}
