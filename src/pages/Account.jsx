// My account (WBS 6.1.2): each role sees only its own information.
import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { fmtDate, fmtTime, todayISO, usd } from '../lib/util.js';
import { Button, Card, DetailRow, Empty, Modal, Note, Page, Pill, StatusPill, Mock } from '../ui/ui.jsx';
import { ROLE_NAMES } from './Volunteer.jsx';

const RIDE_FLOW = ['Requested', 'Confirmed', 'Completed'];

export function TabLinks({ base, tabs, current }) {
  return (
    <nav className="tabs" aria-label="Sections">
      {tabs.map(([key, label]) => (
        <Link key={key} to={`${base}?tab=${key}`} className={current === key ? 'active' : ''} aria-current={current === key ? 'page' : undefined}>{label}</Link>
      ))}
    </nav>
  );
}

export function Account() {
  const { state, user, cancelBooking, requestRefund } = useStore();
  const [params] = useSearchParams();
  const [cancelRef, setCancelRef] = useState(null);
  if (!user) return <Navigate to="/signin?next=/account" replace />;

  const mine = state.bookings.filter((b) => b.userId === user.id);
  const apps = state.volunteerApps.filter((a) => a.userId === user.id);
  const isVolunteer = user.role === 'volunteer';
  const tabs = [
    ['bookings', 'Bookings'],
    ['rides', 'Rides'],
    ['care', 'Home care'],
    ['invoices', 'Invoices'],
    ['reminders', 'Reminders'],
    ...(user.role === 'donor' || state.donations.some((d) => d.userId === user.id) ? [['donations', 'Donations']] : []),
    ...(isVolunteer ? [['assignments', 'My assignments']] : []),
    ...(isVolunteer || apps.length ? [['applications', 'Volunteer applications']] : []),
    ['profile', 'Profile'],
  ];
  const tab = tabs.some(([k]) => k === params.get('tab')) ? params.get('tab') : isVolunteer ? 'assignments' : 'bookings';
  const today = todayISO();
  const upcoming = (b) => b.date >= today && !['Canceled', 'Completed'].includes(b.status);
  const toCancel = mine.find((b) => b.ref === cancelRef);

  const bookingCard = (b) => (
    <Card key={b.ref}>
      <div className="spread">
        <div className="stack stack--tight" style={{ gap: 6 }}>
          <h4>{b.title}</h4>
          <span className="small">{fmtDate(b.date)}{b.start != null ? ` · ${b.meta?.timeLabel || fmtTime(b.start)}` : ''} · {b.ref}</span>
        </div>
        <div className="row"><StatusPill status={b.status} />{b.refund && <Pill kind="warn">Refund {b.refund.toLowerCase()}</Pill>}</div>
      </div>
      {b.rows.slice(0, 3).map(([l, v]) => <DetailRow key={l} label={l} value={v} />)}
      <div className="row">
        <Button small to={`/confirmation/${b.ref}`}>View details</Button>
        {b.total > 0 && <Button small to={`/receipt/${b.ref}`}>Receipt</Button>}
        {upcoming(b) && <Button small danger onClick={() => setCancelRef(b.ref)}>Cancel</Button>}
      </div>
    </Card>
  );

  return (
    <Page crumbs={[['My account']]} title={`Hello, ${user.name.split(' ')[0]}`} intro={`Signed in as ${user.email} · ${user.role} account`}>
      <TabLinks base="/account" tabs={tabs} current={tab} />
      <div className="stack" style={{ maxWidth: 1000 }}>
        {tab === 'bookings' && (
          <>
            <h3 style={{ fontSize: 21 }}>Upcoming</h3>
            {mine.filter(upcoming).length === 0 ? <Empty action={<Button primary to="/">Browse services</Button>}>No upcoming bookings.</Empty> : mine.filter(upcoming).map(bookingCard)}
            <h3 style={{ fontSize: 21 }}>Past & canceled</h3>
            {mine.filter((b) => !upcoming(b)).length === 0 ? <Empty>Nothing here yet.</Empty> : mine.filter((b) => !upcoming(b)).map(bookingCard)}
          </>
        )}

        {tab === 'rides' && (() => {
          const rides = mine.filter((b) => b.type === 'ride' || b.type === 'shuttle' || b.meta?.destination || b.meta?.shuttle);
          return rides.length === 0 ? <Empty action={<Button primary to="/transport">Book a ride</Button>}>No rides yet.</Empty> : rides.map((b) => (
            <Card key={b.ref} title={b.title} actions={<Mock what="Ride status is updated by staff in this demo; no live tracking" />}>
              <span className="small">{fmtDate(b.date)} · {b.ref}</span>
              <ol className="row" aria-label="Ride status" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {(b.status === 'Canceled' ? ['Requested', 'Canceled'] : RIDE_FLOW).map((s, i, arr) => {
                  const reached = b.status === 'Canceled' ? true : arr.indexOf(b.status) >= i || (b.status === 'Confirmed' && s === 'Requested');
                  return <li key={s}><Pill kind={reached ? (s === 'Canceled' ? 'error' : s === 'Completed' ? 'free' : undefined) : 'muted'}>{reached ? '✓ ' : ''}{s}</Pill>{i < arr.length - 1 && ' → '}</li>;
                })}
              </ol>
              {b.rows.slice(0, 3).map(([l, v]) => <DetailRow key={l} label={l} value={v} />)}
              <div className="row">{upcoming(b) && <Button small danger onClick={() => setCancelRef(b.ref)}>Cancel ride</Button>}</div>
            </Card>
          ));
        })()}

        {tab === 'care' && (() => {
          const visits = mine.filter((b) => b.meta?.caregiverId);
          return visits.length === 0 ? <Empty action={<Button primary to="/care">Request home care</Button>}>No home care visits yet.</Empty> : visits.map((b) => (
            <Card key={b.ref} title={`Visit · ${fmtDate(b.date)}`}>
              <div className="row"><StatusPill status={b.status} /><span className="small">{b.ref}</span></div>
              {b.rows.slice(0, 3).map(([l, v]) => <DetailRow key={l} label={l} value={v} />)}
              {b.visitNote ? <Note>Caregiver’s note: {b.visitNote} <Mock what="Visit notes are seeded demo data" /></Note> : <p className="small">{upcoming(b) ? 'Your caregiver will add notes after the visit.' : 'No notes recorded.'}</p>}
              {upcoming(b) && <div><Button small danger onClick={() => setCancelRef(b.ref)}>Cancel visit</Button></div>}
            </Card>
          ));
        })()}

        {tab === 'invoices' && (() => {
          const inv = mine.filter((b) => b.total > 0 && b.payment);
          return (
            <Card title="Invoices" actions={<Mock what="Refunds are simulated; no money moves" />}>
              {inv.length === 0 ? <Empty>No paid bookings yet.</Empty> : (
                <table className="table">
                  <thead><tr><th>Invoice</th><th>Service</th><th>Date</th><th>Amount</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {inv.map((b) => (
                      <tr key={b.ref}>
                        <td>{b.ref.replace('BCS-', 'INV-')}</td><td>{b.title}</td><td>{fmtDate(b.createdAt)}</td><td>{usd(b.total)}</td>
                        <td><StatusPill status={b.refund === 'Approved' ? 'Refunded' : b.refund === 'Requested' ? 'Requested' : b.refund === 'Denied' ? 'Denied' : 'Paid'} /></td>
                        <td className="row">
                          <Button small to={`/receipt/${b.ref}`}>Receipt</Button>
                          {!b.refund && b.status !== 'Completed' && <Button small onClick={() => requestRefund(b.ref)}>Request refund</Button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="small">“Requested” refunds are reviewed by staff, usually within 5 business days.</p>
            </Card>
          );
        })()}

        {tab === 'reminders' && (
          <Card title="Reminders" actions={<Mock what="No email or text message is sent" />}>
            {mine.filter((b) => b.reminder && upcoming(b)).length === 0 ? <Empty>No reminders set. Tick “Send me a reminder” when you book.</Empty>
              : mine.filter((b) => b.reminder && upcoming(b)).map((b) => <DetailRow key={b.ref} label={`${b.title} · ${fmtDate(b.date)}`} value={`${b.reminder.channel}, ${b.reminder.timing}`} />)}
          </Card>
        )}

        {tab === 'donations' && (
          <Card title="Donations">
            <p>{state.donations.filter((d) => d.userId === user.id).length} gifts on record.</p>
            <div className="row"><Button primary to="/donate/history">Open donation history</Button><Button to="/donate/amount">Make a donation</Button></div>
          </Card>
        )}

        {tab === 'assignments' && (() => {
          const list = state.assignments.filter((a) => a.volunteerId === user.id).sort((a, b) => a.date.localeCompare(b.date));
          return (
            <Card title="My assignments">
              {list.length === 0 ? <Empty>No assignments yet. Staff will add them once your application is approved.</Empty> : (
                <table className="table">
                  <thead><tr><th>Date</th><th>Time</th><th>Assignment</th><th>Where</th><th>Status</th></tr></thead>
                  <tbody>{list.map((a) => <tr key={a.id}><td>{fmtDate(a.date)}</td><td>{fmtTime(a.start)}</td><td>{a.title}</td><td>{a.place}</td><td><StatusPill status={a.status} /></td></tr>)}</tbody>
                </table>
              )}
            </Card>
          );
        })()}

        {tab === 'applications' && (
          <Card title="Volunteer applications">
            {apps.length === 0 ? <Empty action={<Button to="/volunteer">Volunteer</Button>}>No applications.</Empty> : apps.map((a) => (
              <div key={a.ref} className="spread"><span>{ROLE_NAMES[a.role]} · {a.ref} · {fmtDate(a.date)}</span><StatusPill status={a.status} /></div>
            ))}
          </Card>
        )}

        {tab === 'profile' && (
          <Card title="Profile">
            <DetailRow label="Name" value={user.name} />
            <DetailRow label="Email" value={user.email} />
            <DetailRow label="Phone" value={user.phone || '—'} />
            <DetailRow label="Role" value={user.role} />
            <p className="small">Demo: profile editing and password changes are not part of this prototype.</p>
          </Card>
        )}
      </div>

      {toCancel && (
        <Modal title="Cancel this booking?" onClose={() => setCancelRef(null)}
          footer={<><Button onClick={() => setCancelRef(null)}>Keep booking</Button><Button primary onClick={() => { cancelBooking(toCancel.ref); setCancelRef(null); }}>Yes, cancel</Button></>}>
          <p>{toCancel.title} on {fmtDate(toCancel.date)} ({toCancel.ref}).</p>
          {toCancel.total > 0 && toCancel.payment ? <Note>You paid {usd(toCancel.total)}. Canceling sends a refund request to our staff.</Note> : <p className="small">No payment was taken for this booking.</p>}
        </Modal>
      )}
    </Page>
  );
}
