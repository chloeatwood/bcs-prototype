// Room booking (WBS 1.1) with catering, cleaning and equipment as add-ons only (1.2, 1.3).
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CATERING, CATERING_LEAD_DAYS, CLEANING, EQUIPMENT, ROOMS, ROOM_HOURS } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { equipmentLeft, roomConflict, roomFullyBooked } from '../lib/availability.js';
import { addDays, daysFromToday, fmtDate, fmtRange, fmtTime, money, todayISO, usd, focusFirstError } from '../lib/util.js';
import Calendar from '../ui/Calendar.jsx';
import {
  Alert, Button, Card, Choice, Columns, DetailRow, Divider, Empty, FeePill, Field, Modal, Note, Page, PageActions, Pill, Stepper,
} from '../ui/ui.jsx';

const STEPS = { steps: ['Room & time', 'Add-ons', 'Payment'] };
export const START_TIMES = Array.from({ length: (ROOM_HOURS.close - ROOM_HOURS.open) / 30 }, (_, i) => ROOM_HOURS.open + i * 30);

export function RoomListing() {
  const { state } = useStore();
  const [params, setParams] = useSearchParams();
  const [date, setDate] = useState(params.get('date') || addDays(1));
  const [guests, setGuests] = useState(params.get('guests') || '');
  const applied = { date: params.get('date') || '', guests: Number(params.get('guests') || 0) };
  const rooms = ROOMS.filter((r) => !applied.guests || r.capacity >= applied.guests);

  return (
    <Page crumbs={[['Book a room']]} title="Book a room" intro={`${rooms.length} room${rooms.length === 1 ? '' : 's'} available${applied.date ? ` on ${fmtDate(applied.date)}` : ''}. Rooms are billed by the hour.`}>
      <form
        className="card"
        style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: 24 }}
        onSubmit={(e) => {
          e.preventDefault();
          setParams({ date, ...(guests ? { guests } : {}) });
        }}
      >
        <Field label="Date" type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} className="grow" />
        <Field label="Attendance" type="number" min={1} max={200} placeholder="Number of guests" value={guests} onChange={(e) => setGuests(e.target.value)} />
        <button className="btn btn--primary" type="submit">Find rooms</button>
      </form>
      {rooms.length === 0 ? (
        <Empty action={<Button onClick={() => { setGuests(''); setParams({}); }}>Clear filters</Button>}>
          No room holds {applied.guests} guests. Our largest room, the Community hall, holds 80.
        </Empty>
      ) : (
        <div className="grid-2">
          {rooms.map((r) => {
            const full = applied.date && roomFullyBooked(state.bookings, r.id, applied.date);
            const q = new URLSearchParams({ ...(applied.date ? { date: applied.date } : {}), ...(applied.guests ? { guests: applied.guests } : {}) });
            return (
              <Card key={r.id} title={r.name}>
                <div className="row"><Pill>Up to {r.capacity} guests</Pill><FeePill amount={state.fees.room[r.id]} suffix="/h" /></div>
                <p>{r.desc}</p>
                <p className="small"><strong>Good for:</strong> {r.suggested.join(' · ')}</p>
                {full ? <Pill kind="error">Fully booked on this date</Pill> : <Button primary block to={`/rooms/${r.id}?${q}`}>Book this room</Button>}
              </Card>
            );
          })}
        </div>
      )}
    </Page>
  );
}

export function RoomDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useStore();
  const room = ROOMS.find((r) => r.id === id);
  const [date, setDate] = useState(params.get('date') || '');
  const [start, setStart] = useState(Number(params.get('start') || 10 * 60));
  const [hours, setHours] = useState(Number(params.get('hours') || 2));
  const [guests, setGuests] = useState(params.get('guests') || '');
  const [event, setEvent] = useState(params.get('event') || '');
  const [touched, setTouched] = useState(false);
  if (!room) return <Page title="Room not found"><Button to="/rooms">Back to rooms</Button></Page>;

  const rate = state.fees.room[room.id];
  const conflict = date ? roomConflict(state.bookings, room.id, date, start, hours) : null;
  const g = Number(guests);
  const errors = {
    date: !date ? 'Choose a date.' : null,
    guests: !g ? 'Enter how many guests to expect.' : g > room.capacity ? `This room holds up to ${room.capacity} guests.` : null,
    event: !event ? 'Choose an event type.' : null,
  };
  const valid = !errors.date && !errors.guests && !errors.event && !conflict;
  const go = () => {
    setTouched(true);
    if (!valid) return focusFirstError();
    navigate(`/rooms/${room.id}/addons?${new URLSearchParams({ date, start, hours, guests: g, event })}`);
  };

  return (
    <Page crumbs={[['Book a room', '/rooms'], [room.name]]} progress={{ ...STEPS, current: 0 }} title={room.name} intro={room.desc}>
      <Columns
        aside={
          <>
            <Card summary title="Your reservation">
              <span><Pill>{room.name}</Pill></span>
              <p>{date ? fmtDate(date) : 'Choose a date'}<br />{fmtRange(start, hours)} · {hours} hour{hours > 1 ? 's' : ''}<br />{g || '—'} attendees · capacity {room.capacity}</p>
              <Divider />
              <DetailRow label={`${room.name} · ${hours} h × ${usd(rate)}`} value={usd(rate * hours)} />
              <Divider />
              <DetailRow total label="Subtotal" value={usd(rate * hours)} />
              <p className="small">Add-ons are chosen on the next step.</p>
            </Card>
            <Note>Planning a wedding, funeral or large celebration? The Event package bundles a venue, equipment and catering in one checkout. <Link to="/packages/event">See the Event package</Link>.</Note>
          </>
        }
      >
        <Card title="About this room">
          <div className="row">{room.amenities.map((a) => <Pill key={a} kind="muted">{a}</Pill>)}</div>
          <DetailRow label="Hourly rate" value={`${usd(rate)} / hour`} />
          <DetailRow label="Capacity" value={`${room.capacity} guests`} />
        </Card>
        <Card title="Suggested events">
          <p className="small">Pick the event closest to yours so we can set up the room.</p>
          <div className="row">
            {[...room.suggested, 'Other'].map((s) => (
              <Button key={s} small selected={event === s} aria-pressed={event === s} onClick={() => setEvent(s)}>{s}</Button>
            ))}
          </div>
          {touched && errors.event && <span className="field__error">{errors.event}</span>}
        </Card>
        <Card title="Choose your date & time">
          <Calendar value={date} onChange={setDate} minOffset={0} isDisabled={(iso) => (roomFullyBooked(state.bookings, room.id, iso) ? 'Fully booked' : false)} />
          {touched && errors.date && <span className="field__error">{errors.date}</span>}
          <div className="form-row form-row--3">
            <Field as="select" label="Start time" value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {START_TIMES.map((t) => <option key={t} value={t} disabled={date === todayISO() && t < new Date().getHours() * 60}>{fmtTime(t)}</option>)}
            </Field>
            <Field as="select" label="Length" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6, 8].map((h) => <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''}</option>)}
            </Field>
            <Field label="Guests" type="number" min={1} max={room.capacity} value={guests} onChange={(e) => setGuests(e.target.value)} error={touched ? errors.guests : null} />
          </div>
          {conflict && <Alert>{conflict}</Alert>}
          {date && !conflict && <Pill kind="free">Available {fmtRange(start, hours)}</Pill>}
        </Card>
        <PageActions>
          <Button to="/rooms">Back to room results</Button>
          <Button primary onClick={go} aria-disabled={!!conflict}>Continue to add-ons</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}

/** Add-on state shared by the room flow and the Event package. */
export const defaultAddons = (guests) => ({ catering: 'none', menu: { tea: guests || 1, lunch: 0, platter: 0 }, dietary: '', cleaning: 'standard', equipment: [], notes: '' });

export function addonItems(addons, fees) {
  const items = [];
  if (addons.catering === 'menu')
    CATERING.forEach((c) => {
      const qty = addons.menu[c.id];
      if (qty > 0) items.push({ label: `${c.name} · ${qty} × ${usd(fees.catering[c.id])}`, amount: qty * fees.catering[c.id] });
    });
  const cl = CLEANING.find((c) => c.id === addons.cleaning);
  items.push({ label: cl.name, amount: fees.cleaning[cl.id] });
  addons.equipment.forEach((id) => {
    const e = EQUIPMENT.find((x) => x.id === id);
    items.push({ label: `${e.name} · 1 rental`, amount: fees.equipment[id] });
  });
  return items;
}

export function AddOnSections({ addons, setAddons, date, guests }) {
  const { state } = useStore();
  const fees = state.fees;
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuDraft, setMenuDraft] = useState(addons.menu);
  const tooSoon = date && daysFromToday(date) < CATERING_LEAD_DAYS;
  const foodTotal = (menu) => CATERING.reduce((s, c) => s + menu[c.id] * fees.catering[c.id], 0);
  const menuSummary = CATERING.filter((c) => addons.menu[c.id] > 0).map((c) => `${c.name} × ${addons.menu[c.id]}`).join(', ');

  return (
    <>
      <Card title="Food & catering">
        <div className="row"><Pill>Optional</Pill><span className="small">Choose refreshments for your group. Catering needs {CATERING_LEAD_DAYS} days’ notice.</span></div>
        {tooSoon && <Alert>Catering isn’t available for events less than {CATERING_LEAD_DAYS} days away. Choose a later date or bring your own refreshments.</Alert>}
        <Choice type="radio" name="catering" checked={addons.catering === 'menu'} disabled={tooSoon}
          onChange={() => { setMenuDraft(addons.menu); setMenuOpen(true); }}
          title="Catering menu" desc={addons.catering === 'menu' ? menuSummary : 'Tea & coffee, sandwich lunch or pastry platters'} value={addons.catering === 'menu' ? usd(foodTotal(addons.menu)) : undefined} />
        <Choice type="radio" name="catering" checked={addons.catering === 'none' || tooSoon} onChange={() => setAddons({ ...addons, catering: 'none' })}
          title="No food or drinks" desc="Bring your own refreshments at no extra charge." value="Free" />
        <div><Button disabled={tooSoon} onClick={() => { setMenuDraft(addons.catering === 'menu' ? addons.menu : { ...addons.menu, tea: guests || 1 }); setMenuOpen(true); }}>Choose or edit menu</Button></div>
      </Card>
      <Card title="Cleaning">
        {CLEANING.map((c) => (
          <Choice key={c.id} type="radio" name="cleaning" checked={addons.cleaning === c.id} onChange={() => setAddons({ ...addons, cleaning: c.id })}
            title={c.name} desc={c.desc} value={money(fees.cleaning[c.id])} />
        ))}
      </Card>
      <Card title="Event equipment">
        <p className="small">Equipment is available only with your room reservation.</p>
        {EQUIPMENT.map((e) => {
          const left = date ? equipmentLeft(state.bookings, e.id, date) : e.stock;
          const on = addons.equipment.includes(e.id);
          const out = left <= 0 && !on;
          return (
            <Choice key={e.id} checked={on} disabled={out}
              onChange={() => setAddons({ ...addons, equipment: on ? addons.equipment.filter((x) => x !== e.id) : [...addons.equipment, e.id] })}
              title={e.name} desc={out ? 'All units are already booked on this date.' : `${e.desc} · ${left} available`} value={money(fees.equipment[e.id])} />
          );
        })}
      </Card>
      <Field as="textarea" label="Food needs or setup notes (optional)" value={addons.notes} onChange={(e) => setAddons({ ...addons, notes: e.target.value })} maxLength={500} />
      {menuOpen && (
        <Modal
          title="Food & catering"
          onClose={() => setMenuOpen(false)}
          footer={
            <>
              <Button onClick={() => setMenuOpen(false)}>Cancel</Button>
              <Button primary disabled={foodTotal(menuDraft) === 0}
                onClick={() => { setAddons({ ...addons, catering: 'menu', menu: menuDraft }); setMenuOpen(false); }}>
                Apply menu · {usd(foodTotal(menuDraft))}
              </Button>
            </>
          }
        >
          <p className="small">Quantities for {guests || '—'} guests. Prices include service.</p>
          {CATERING.map((c) => (
            <div key={c.id} className={`choice ${menuDraft[c.id] > 0 ? 'choice--selected' : ''}`}>
              <span className="choice__body">
                <span className="choice__title">{c.name}</span>
                <span className="choice__desc">{c.desc} · {usd(fees.catering[c.id])} {c.unit}</span>
              </span>
              <Stepper label={c.name} value={menuDraft[c.id]} max={200} onChange={(v) => setMenuDraft({ ...menuDraft, [c.id]: v })} />
              <span className="choice__value" style={{ width: 70, textAlign: 'right' }}>{usd(menuDraft[c.id] * fees.catering[c.id])}</span>
            </div>
          ))}
          <Field label="Dietary notes" placeholder="e.g. one dairy-free milk option, two vegetarian lunches"
            value={addons.dietary} onChange={(e) => setAddons({ ...addons, dietary: e.target.value })} />
          {foodTotal(menuDraft) === 0 && <span className="field__error">Add at least one item, or cancel and choose “No food or drinks”.</span>}
          <DetailRow total label="Food subtotal" value={usd(foodTotal(menuDraft))} />
        </Modal>
      )}
    </>
  );
}

export function addonRows(addons) {
  const rows = [];
  if (addons.catering === 'menu') rows.push(['Catering', CATERING.filter((c) => addons.menu[c.id] > 0).map((c) => `${c.name} × ${addons.menu[c.id]}`).join(', ')]);
  else rows.push(['Catering', 'None']);
  if (addons.dietary) rows.push(['Dietary notes', addons.dietary]);
  rows.push(['Cleaning', CLEANING.find((c) => c.id === addons.cleaning).name]);
  rows.push(['Equipment', addons.equipment.length ? addons.equipment.map((id) => EQUIPMENT.find((e) => e.id === id).name).join(', ') : 'None']);
  if (addons.notes) rows.push(['Notes', addons.notes]);
  return rows;
}

export function RoomAddons() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state, setDraft } = useStore();
  const room = ROOMS.find((r) => r.id === id);
  const date = params.get('date');
  const start = Number(params.get('start'));
  const hours = Number(params.get('hours'));
  const guests = Number(params.get('guests'));
  const event = params.get('event');
  const [addons, setAddons] = useState(() => defaultAddons(guests));
  if (!room || !date) return <Page title="Start from a room"><Button to="/rooms">Back to rooms</Button></Page>;

  const rate = state.fees.room[room.id];
  const items = [{ label: `${room.name} · ${hours} h × ${usd(rate)}`, amount: rate * hours }, ...addonItems(addons, state.fees, guests)];
  const total = items.reduce((s, i) => s + i.amount, 0);
  const back = `/rooms/${room.id}?${params}`;

  const review = () => {
    setDraft({
      type: 'room', title: room.name, date, start, timeLabel: fmtRange(start, hours), noun: 'reservation',
      rows: [['Room', room.name], ['Event', event], ['Time', fmtRange(start, hours)], ['Guests', String(guests)], ...addonRows(addons)],
      items, total,
      meta: { roomId: room.id, hours, guests, equipment: addons.equipment, timeLabel: fmtRange(start, hours) },
      back: `/rooms/${room.id}/addons?${params}`, backLabel: 'Back to add-ons',
      crumbs: [['Book a room', '/rooms'], [room.name, back], ['Payment']], progress: { ...STEPS, current: 2 },
      reviewTitle: 'Review & reserve your room', summaryTitle: 'Your reservation',
      next: ['Arrive 15 minutes early; the front desk will open the room.', 'Equipment is set up before you arrive.', 'Need to cancel? Do it from My account for a refund request.'],
    });
    navigate('/checkout');
  };

  return (
    <Page crumbs={[['Book a room', '/rooms'], [room.name, back], ['Add-ons']]} progress={{ ...STEPS, current: 1 }} title="Make the room work for you" intro="Add food, cleaning or equipment to your reservation. Everything here is optional.">
      <Columns
        aside={
          <>
            <Card summary title="Your reservation">
              <span><Pill>{room.name}</Pill></span>
              <p>{fmtDate(date)}<br />{fmtRange(start, hours)} · {hours} hours<br />{guests} attendees · {event}</p>
              <Divider />
              {items.map((i) => <DetailRow key={i.label} label={i.label} value={money(i.amount)} />)}
              <Divider />
              <DetailRow total label="Total" value={usd(total)} />
              <p className="small">No additional service fees. All amounts in USD.</p>
            </Card>
            <Note>All add-ons are optional. Menu quantities and equipment are subject to the availability shown here. No separate equipment booking is needed.</Note>
          </>
        }
      >
        <AddOnSections addons={addons} setAddons={setAddons} date={date} guests={guests} />
        <PageActions>
          <Button to={back}>Back to room & time</Button>
          <Button primary onClick={review}>Review & pay {usd(total)}</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}
