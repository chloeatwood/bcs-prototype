// Staff and admin screens. Staff run day-to-day operations; admins also manage users, fees and reports.
import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { CATERING, EQUIPMENT, ROOMS } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { fmtDate, fmtTime, isEmail, required, todayISO, usd } from '../lib/util.js';
import { Alert, Button, Card, DetailRow, Empty, Field, Note, Page, Pill, StatusPill, Mock } from '../ui/ui.jsx';
import { TabLinks } from './Account.jsx';
import { ROLE_NAMES } from './Volunteer.jsx';

const TYPE_LABEL = { room: 'Room', class: 'Class', waitlist: 'Waitlist', ride: 'Ride', shuttle: 'Shuttle', care: 'Home care', package: 'Package' };

function useGate(roles) {
  const { user } = useStore();
  if (!user) return <Navigate to="/signin" replace />;
  if (!roles.includes(user.role)) return <Page title="Staff only" intro="Your account doesn’t have access to this area."><Button to="/account">Go to My account</Button></Page>;
  return null;
}

export function Staff() {
  const gate = useGate(['staff', 'admin']);
  const { state, setAppStatus, addAssignment, setAssignmentStatus, setBookingStatus, setRefund, setEquipmentState } = useStore();
  const [params] = useSearchParams();
  const [typeFilter, setTypeFilter] = useState('All');
  const [form, setForm] = useState({ volunteerId: '', kind: 'Ride', title: '', date: '', start: 9 * 60, place: '' });
  const [formErr, setFormErr] = useState('');
  const [saved, setSaved] = useState('');
  if (gate) return gate;

  const tabs = [['schedule', 'Schedule'], ['applications', 'Volunteer applications'], ['assign', 'Assignments'], ['rides', 'Rides'], ['equipment', 'Equipment'], ['refunds', 'Refunds']];
  const tab = tabs.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'schedule';
  const today = todayISO();
  const nameOf = (id) => state.users.find((u) => u.id === id)?.name;
  const who = (b) => b.contact?.name || nameOf(b.userId) || 'Guest';
  const volunteers = state.users.filter((u) => u.role === 'volunteer');
  const pendingApps = state.volunteerApps.filter((a) => a.status === 'Pending review').length;
  const refunds = state.bookings.filter((b) => b.refund);

  return (
    <Page crumbs={[['Staff tools']]} title="Staff tools" intro={`${state.bookings.filter((b) => b.date === today && b.status !== 'Canceled').length} bookings today · ${pendingApps} applications waiting · ${refunds.filter((b) => b.refund === 'Requested').length} refund requests`}>
      <TabLinks base="/staff" tabs={tabs} current={tab} />

      {tab === 'schedule' && (
        <Card title="Upcoming bookings" actions={<Field as="select" label="Type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>{['All', ...Object.values(TYPE_LABEL)].map((t) => <option key={t}>{t}</option>)}</Field>}>
          {(() => {
            const list = state.bookings.filter((b) => b.date >= today && (typeFilter === 'All' || TYPE_LABEL[b.type] === typeFilter)).sort((a, b) => (a.date + (a.start ?? 0)).localeCompare(b.date + (b.start ?? 0)));
            return list.length === 0 ? <Empty>No upcoming bookings{typeFilter !== 'All' ? ` of type ${typeFilter}` : ''}.</Empty> : (
              <table className="table">
                <thead><tr><th>Date</th><th>Time</th><th>Type</th><th>Booking</th><th>Client</th><th>Status</th></tr></thead>
                <tbody>{list.map((b) => (
                  <tr key={b.ref}><td>{fmtDate(b.date)}</td><td>{b.meta?.timeLabel || (b.start != null ? fmtTime(b.start) : '—')}</td><td>{TYPE_LABEL[b.type]}</td>
                    <td>{b.title}<br /><span className="small">{b.ref}</span></td><td>{who(b)}</td><td><StatusPill status={b.status} /></td></tr>
                ))}</tbody>
              </table>
            );
          })()}
        </Card>
      )}

      {tab === 'applications' && (
        <div className="stack">
          {state.volunteerApps.length === 0 && <Empty>No applications.</Empty>}
          {state.volunteerApps.map((a) => (
            <Card key={a.ref} title={`${a.name} · ${ROLE_NAMES[a.role]}`} actions={<StatusPill status={a.status} />}>
              <span className="small">{a.ref} · submitted {fmtDate(a.date)} · {a.email} · {a.phone}</span>
              {a.details.map(([l, v]) => <DetailRow key={l} label={l} value={v} />)}
              {a.status === 'Pending review' && (
                <div className="row">
                  <Button primary small onClick={() => setAppStatus(a.ref, 'Approved')}>Approve</Button>
                  <Button small danger onClick={() => setAppStatus(a.ref, 'Rejected')}>Reject</Button>
                  <Mock what="Background, licence and reference checks are not actually run" />
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === 'assign' && (
        <div className="grid-2">
          <Card title="New assignment">
            {saved && <Alert kind="ok">{saved}</Alert>}
            {formErr && <Alert>{formErr}</Alert>}
            <Field as="select" label="Volunteer" value={form.volunteerId} onChange={(e) => setForm({ ...form, volunteerId: e.target.value })}>
              <option value="">Choose an approved volunteer…</option>
              {volunteers.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </Field>
            <div className="form-row">
              <Field as="select" label="Kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>{['Ride', 'Shuttle', 'Home care', 'Class'].map((k) => <option key={k}>{k}</option>)}</Field>
              <Field label="Date" type="date" min={today} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <Field label="Assignment" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Drive: Oak Street → Clinic" />
            <div className="form-row">
              <Field as="select" label="Start" value={form.start} onChange={(e) => setForm({ ...form, start: Number(e.target.value) })}>{Array.from({ length: 27 }, (_, i) => 7 * 60 + i * 30).map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</Field>
              <Field label="Where" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} />
            </div>
            <div>
              <Button primary onClick={() => {
                if (!form.volunteerId || !form.date || !required(form.title) || !required(form.place)) { setSaved(''); return setFormErr('Fill in volunteer, date, assignment and place.'); }
                addAssignment(form); setFormErr(''); setSaved(`Assigned to ${nameOf(form.volunteerId)}. They’ll see it in My account.`);
                setForm({ ...form, title: '', place: '' });
              }}>Assign</Button>
            </div>
          </Card>
          <Card title="All assignments">
            {state.assignments.length === 0 ? <Empty>No assignments.</Empty> : state.assignments.map((a) => (
              <div key={a.id} className="stack stack--tight" style={{ gap: 6, borderBottom: '1px solid var(--lavender)', paddingBottom: 12 }}>
                <div className="spread"><strong>{a.title}</strong><StatusPill status={a.status} /></div>
                <span className="small">{nameOf(a.volunteerId)} · {fmtDate(a.date)} {fmtTime(a.start)} · {a.place}</span>
                {a.status === 'Scheduled' && <div className="row"><Button small onClick={() => setAssignmentStatus(a.id, 'Completed')}>Mark completed</Button><Button small danger onClick={() => setAssignmentStatus(a.id, 'Canceled')}>Cancel</Button></div>}
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === 'rides' && (
        <Card title="Rides & shuttle seats">
          {(() => {
            const rides = state.bookings.filter((b) => b.type === 'ride' || b.type === 'shuttle');
            return rides.length === 0 ? <Empty>No rides.</Empty> : (
              <table className="table">
                <thead><tr><th>Date</th><th>Ride</th><th>Client</th><th>Status</th><th>Update</th></tr></thead>
                <tbody>{rides.map((b) => (
                  <tr key={b.ref}><td>{fmtDate(b.date)} {b.start != null && fmtTime(b.start)}</td><td>{b.rows.slice(0, 2).map(([, v]) => v).join(' · ')}<br /><span className="small">{b.ref}</span></td><td>{who(b)}</td>
                    <td><StatusPill status={b.status} /></td>
                    <td>{b.status === 'Confirmed' ? <div className="row"><Button small onClick={() => setBookingStatus(b.ref, 'Completed')}>Completed</Button><Button small danger onClick={() => setBookingStatus(b.ref, 'Canceled')}>Cancel</Button></div> : '—'}</td></tr>
                ))}</tbody>
              </table>
            );
          })()}
        </Card>
      )}

      {tab === 'equipment' && (
        <Card title="Equipment check-out & return">
          {(() => {
            const list = state.bookings.filter((b) => b.meta?.equipment?.length && b.status !== 'Canceled');
            return list.length === 0 ? <Empty>No equipment rentals.</Empty> : (
              <table className="table">
                <thead><tr><th>Date</th><th>Booking</th><th>Equipment</th><th>State</th><th>Update</th></tr></thead>
                <tbody>{list.map((b) => {
                  const st = b.equipmentState || 'Reserved';
                  return (
                    <tr key={b.ref}><td>{fmtDate(b.date)}</td><td>{b.title} · {who(b)}<br /><span className="small">{b.ref}</span></td>
                      <td>{b.meta.equipment.map((id) => EQUIPMENT.find((e) => e.id === id).name).join(', ')}</td><td><Pill kind={st === 'Returned' ? 'free' : st === 'Checked out' ? 'warn' : undefined}>{st}</Pill></td>
                      <td>{st === 'Reserved' && <Button small onClick={() => setEquipmentState(b.ref, 'Checked out')}>Check out</Button>}{st === 'Checked out' && <Button small onClick={() => setEquipmentState(b.ref, 'Returned')}>Mark returned</Button>}</td></tr>
                  );
                })}</tbody>
              </table>
            );
          })()}
        </Card>
      )}

      {tab === 'refunds' && (
        <Card title="Refund requests" actions={<Mock what="Approving a refund moves no money" />}>
          {refunds.length === 0 ? <Empty>No refund requests.</Empty> : (
            <table className="table">
              <thead><tr><th>Booking</th><th>Client</th><th>Amount</th><th>Status</th><th>Decision</th></tr></thead>
              <tbody>{refunds.map((b) => (
                <tr key={b.ref}><td>{b.title}<br /><span className="small">{b.ref} · {b.status}</span></td><td>{who(b)}</td><td>{usd(b.total)}</td>
                  <td><StatusPill status={b.refund === 'Approved' ? 'Refunded' : b.refund} /></td>
                  <td>{b.refund === 'Requested' ? <div className="row"><Button small primary onClick={() => setRefund(b.ref, 'Approved')}>Approve</Button><Button small danger onClick={() => setRefund(b.ref, 'Denied')}>Deny</Button></div> : '—'}</td></tr>
              ))}</tbody>
            </table>
          )}
          <p className="small">Approving a refund marks it refunded; no money moves in this demo.</p>
        </Card>
      )}
    </Page>
  );
}

export function Admin() {
  const gate = useGate(['admin']);
  const { state, user, setUser, addUser, setFee } = useStore();
  const [params] = useSearchParams();
  const [nu, setNu] = useState({ name: '', email: '', role: 'staff' });
  const [msg, setMsg] = useState(null);
  if (gate) return gate;
  const tabs = [['users', 'Users & roles'], ['fees', 'Services & fees'], ['reports', 'Reports'], ['donations', 'Donations']];
  const tab = tabs.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'users';
  const f = state.fees;

  const feeInput = (label, group, key, value) => (
    <div className="spread" key={`${group}-${key}`}>
      <label htmlFor={`fee-${group}-${key}`}>{label}</label>
      <input id={`fee-${group}-${key}`} type="number" min={0} step="1" value={value} style={{ width: 110 }} className="btn btn--sm"
        onChange={(e) => setFee(group, key, Math.max(0, Number(e.target.value) || 0))} />
    </div>
  );

  const paid = state.bookings.filter((b) => b.payment && b.status !== 'Canceled');
  const byType = Object.entries(TYPE_LABEL).map(([t, label]) => {
    const list = state.bookings.filter((b) => b.type === t);
    return { label, count: list.length, revenue: list.filter((b) => b.payment && b.refund !== 'Approved').reduce((s, b) => s + b.total, 0) };
  });
  const maxRev = Math.max(1, ...byType.map((r) => r.revenue));
  const donTotal = state.donations.reduce((s, d) => s + d.amount, 0);

  return (
    <Page crumbs={[['Admin']]} title="Administration" intro="Manage accounts, prices and reports. Changes apply across the whole site immediately.">
      <TabLinks base="/admin" tabs={tabs} current={tab} />

      {tab === 'users' && (
        <div className="stack">
          <Card title="Users">
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{state.users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td><td>{u.email}</td>
                  <td>
                    <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
                    <select id={`role-${u.id}`} className="btn btn--sm" value={u.role} disabled={u.id === user.id} onChange={(e) => setUser(u.id, { role: e.target.value })}>
                      {['client', 'donor', 'volunteer', 'staff', 'admin'].map((r) => <option key={r}>{r}</option>)}
                    </select>
                  </td>
                  <td>{u.disabled ? <Pill kind="error">Deactivated</Pill> : <Pill kind="free">Active</Pill>}</td>
                  <td>{u.id !== user.id && <Button small onClick={() => setUser(u.id, { disabled: !u.disabled })}>{u.disabled ? 'Reactivate' : 'Deactivate'}</Button>}</td>
                </tr>
              ))}</tbody>
            </table>
          </Card>
          <Card title="Add a user">
            {msg && <Alert kind={msg.ok ? 'ok' : 'error'}>{msg.text}</Alert>}
            <div className="form-row form-row--3">
              <Field label="Name" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} />
              <Field label="Email" type="email" value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} />
              <Field as="select" label="Role" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>{['client', 'donor', 'volunteer', 'staff', 'admin'].map((r) => <option key={r}>{r}</option>)}</Field>
            </div>
            <div><Button primary onClick={() => {
              if (!required(nu.name) || !isEmail(nu.email)) return setMsg({ ok: false, text: 'Enter a name and a valid email.' });
              const r = addUser({ ...nu, password: 'demo1234' });
              setMsg(r.ok ? { ok: true, text: `Added ${nu.name}. Temporary password: demo1234.` } : { ok: false, text: r.message });
              if (r.ok) setNu({ name: '', email: '', role: 'staff' });
            }}>Add user</Button></div>
          </Card>
        </div>
      )}

      {tab === 'fees' && (
        <div className="grid-2">
          <div className="stack">
            <Card title="Rooms ($ per hour)">{ROOMS.map((r) => feeInput(r.name, 'room', r.id, f.room[r.id]))}</Card>
            <Card title="Classes ($, 0 = free)">{state.classes.map((c) => feeInput(c.name, 'class', c.id, f.class[c.id]))}</Card>
            <Card title="Transport & care">
              {feeInput('On-demand ride ($ per rider)', 'rideFare', null, f.rideFare)}
              {feeInput('Caregiver ($ per hour)', 'caregiverRate', null, f.caregiverRate)}
            </Card>
          </div>
          <div className="stack">
            <Card title="Catering add-ons">{CATERING.map((c) => feeInput(`${c.name} (${c.unit})`, 'catering', c.id, f.catering[c.id]))}</Card>
            <Card title="Cleaning & equipment add-ons">
              {feeInput('Standard cleaning', 'cleaning', 'standard', f.cleaning.standard)}
              {EQUIPMENT.map((e) => feeInput(e.name, 'equipment', e.id, f.equipment[e.id]))}
            </Card>
            <Note>Prices update the public fee schedule, every booking screen and checkout. Existing bookings keep the price that was paid.</Note>
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="stack">
          <div className="grid-3">
            <Card title="Bookings"><DetailRow total label="All time" value={state.bookings.length} /></Card>
            <Card title="Service revenue"><DetailRow total label="Paid" value={usd(paid.filter((b) => b.refund !== 'Approved').reduce((s, b) => s + b.total, 0))} /></Card>
            <Card title="Donations"><DetailRow total label={`${state.donations.length} gifts`} value={usd(donTotal)} /></Card>
          </div>
          <Card title="By service">
            <table className="table">
              <thead><tr><th>Service</th><th>Bookings</th><th>Revenue</th><th style={{ width: '40%' }}><span className="sr-only">Chart</span></th></tr></thead>
              <tbody>{byType.map((r) => (
                <tr key={r.label}><td>{r.label}</td><td>{r.count}</td><td>{usd(r.revenue)}</td><td><div className="bar" style={{ width: `${(r.revenue / maxRev) * 100}%` }} aria-hidden="true" /></td></tr>
              ))}</tbody>
            </table>
          </Card>
          <Card title="Volunteers">
            <DetailRow label="Active volunteers" value={state.users.filter((u) => u.role === 'volunteer').length} />
            <DetailRow label="Applications waiting" value={state.volunteerApps.filter((a) => a.status === 'Pending review').length} />
            <DetailRow label="Assignments scheduled" value={state.assignments.filter((a) => a.status === 'Scheduled').length} />
          </Card>
        </div>
      )}

      {tab === 'donations' && (
        <Card title="Donation records">
          <table className="table">
            <thead><tr><th>Date</th><th>Reference</th><th>Donor</th><th>Fund</th><th>Frequency</th><th>Amount</th></tr></thead>
            <tbody>{state.donations.map((d) => (
              <tr key={d.ref}><td>{fmtDate(d.date)}</td><td>{d.ref}</td><td>{d.anonymous ? 'Anonymous' : state.users.find((u) => u.id === d.userId)?.name || d.donorName || '—'}</td><td>{d.fund}</td><td>{d.frequency.replace('monthly-canceled', 'monthly (canceled)')}</td><td>{usd(d.amount)}</td></tr>
            ))}</tbody>
          </table>
        </Card>
      )}
    </Page>
  );
}
