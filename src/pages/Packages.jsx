// Packages (WBS 5): Figma's Room + Shuttle and Classes + Shuttle, plus WBS 5.1 Event and 5.2 Care + Transport.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CAREGIVERS, CARE_SERVICES, PACKAGES, ROOMS, SHUTTLE_STOPS, SHUTTLE_TIMES } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { caregiverAvailable, roomConflict, roomFullyBooked, shuttleSeatsLeft } from '../lib/availability.js';
import { CATERING_LEAD_DAYS } from '../data/seed.js';
import { daysFromToday, fmtDate, fmtRange, fmtTime, money, required, usd, weekday, focusFirstError } from '../lib/util.js';
import Calendar from '../ui/Calendar.jsx';
import { Alert, Button, Card, Choice, Columns, DetailRow, Divider, FeePill, Field, Note, Page, PageActions, Pill } from '../ui/ui.jsx';
import { AddOnSections, START_TIMES, addonItems, addonRows, defaultAddons } from './Rooms.jsx';

const CRUMB = ['Packages', '/packages'];

export function PackageChoose() {
  return (
    <Page crumbs={[['Packages']]} title="Bundle services in one booking" intro="Packages combine services so you book and pay once.">
      <div className="grid-2">
        {PACKAGES.map((p) => (
          <Card key={p.id} title={p.name}>
            <span><Pill>{p.tag}</Pill></span>
            <p>{p.desc}</p>
            <Button primary block to={`/packages/${p.id}`}>Choose {p.name}</Button>
          </Card>
        ))}
      </div>
      <div className="stack" style={{ marginTop: 24 }}>
        <Note>Room equipment and catering are add-ons to a room or the Event package, not separate services.</Note>
        <div><Button to="/">Return to services</Button></div>
      </div>
    </Page>
  );
}

function Summary({ title, date, timeLabel, items }) {
  const total = items.reduce((s, i) => s + i.amount, 0);
  return (
    <Card summary title="Package summary">
      <span><Pill>{title}</Pill></span>
      <p>{date ? fmtDate(date) : 'Choose a date'}{timeLabel && <><br />{timeLabel}</>}</p>
      <Divider />
      {items.map((i) => <DetailRow key={i.label} label={i.label} value={money(i.amount)} />)}
      <Divider />
      <DetailRow total label="Total" value={total === 0 ? 'Free' : usd(total)} />
    </Card>
  );
}

const draftBase = (pkg, extra) => ({
  type: 'package', refType: 'package', title: pkg.name, noun: 'package',
  back: `/packages/${pkg.id}`, backLabel: 'Back to package details',
  crumbs: [CRUMB, [pkg.name, `/packages/${pkg.id}`], ['Review']],
  reviewTitle: 'Review & reserve your package', summaryTitle: 'Package summary', ...extra,
});

export function PackageDetails() {
  const { id } = useParams();
  const pkg = PACKAGES.find((p) => p.id === id);
  if (!pkg) return <Page title="Package not found"><Button to="/packages">Back to packages</Button></Page>;
  const C = { 'room-shuttle': RoomShuttle, 'classes-shuttle': ClassesShuttle, event: EventPackage, 'care-transport': CareTransport }[id];
  return <C pkg={pkg} />;
}

function RoomShuttle({ pkg }) {
  const { state, setDraft } = useStore();
  const navigate = useNavigate();
  const room = ROOMS.find((r) => r.id === 'meeting');
  const rate = state.fees.room.meeting;
  const [date, setDate] = useState('');
  const [start, setStart] = useState(10 * 60);
  const [people, setPeople] = useState(6);
  const [stop, setStop] = useState(SHUTTLE_STOPS[1]);
  const [touched, setTouched] = useState(false);
  const out = start - 60, back = start + 120;
  const conflict = date ? roomConflict(state.bookings, room.id, date, start, 2) : null;
  const seatsOut = date ? shuttleSeatsLeft(state.shuttleLoad, date, out) : 12;
  const seatsBack = date ? shuttleSeatsLeft(state.shuttleLoad, date, back) : 12;
  const errors = {
    date: !date ? 'Choose a date.' : null,
    people: people < 1 || people > room.capacity ? `The meeting room holds up to ${room.capacity}.` : people > Math.min(seatsOut, seatsBack) ? `Only ${Math.min(seatsOut, seatsBack)} shuttle seats left on these runs.` : null,
  };
  const items = [{ label: `${room.name} · 2 h × ${usd(rate)}`, amount: rate * 2 }, { label: `Shuttle round trip · ${people} seats`, amount: 0 }];
  const go = () => {
    setTouched(true);
    if (errors.date || errors.people || conflict) return focusFirstError();
    setDraft(draftBase(pkg, {
      date, start, timeLabel: fmtRange(start, 2),
      rows: [['Room', `${room.name} · ${fmtRange(start, 2)}`], ['People', String(people)], ['Shuttle out', `${fmtTime(out)} from ${stop}`], ['Shuttle back', `${fmtTime(back)} to ${stop}`]],
      items, total: rate * 2,
      meta: { roomId: room.id, hours: 2, shuttle: [{ date, time: out, seats: people }, { date, time: back, seats: people }], timeLabel: fmtRange(start, 2) },
      next: [`Board the shuttle at ${stop} at ${fmtTime(out)}.`, 'The room is ready 10 minutes before your start time.'],
    }));
    navigate('/checkout');
  };
  return (
    <Page crumbs={[CRUMB, [pkg.name]]} title={pkg.name} intro={pkg.desc}>
      <Columns aside={<><Summary title={pkg.name} date={date} timeLabel={fmtRange(start, 2)} items={items} /><Note>The shuttle drops your group off an hour before and picks you up right after.</Note></>}>
        <Card title="Room details">
          <div className="row"><Pill>{room.name} · up to {room.capacity}</Pill><FeePill amount={rate} suffix="/h" /><Pill kind="muted">2 hours</Pill></div>
          <p className="small">{room.amenities.join(' · ')}</p>
        </Card>
        <Card title="Date & times">
          <Calendar value={date} onChange={setDate} maxDays={60} isDisabled={(iso) => (weekday(iso) === 0 ? 'No Sunday shuttle' : roomFullyBooked(state.bookings, room.id, iso) ? 'Room fully booked' : false)} />
          {touched && errors.date && <span className="field__error">{errors.date}</span>}
          <div className="form-row">
            <Field as="select" label="Room start time" value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {[10, 11, 12, 13, 14].map((h) => <option key={h} value={h * 60}>{fmtRange(h * 60, 2)}</option>)}
            </Field>
            <Field label="People" type="number" min={1} max={12} value={people} onChange={(e) => setPeople(Number(e.target.value))} error={touched ? errors.people : null} />
          </div>
          {conflict && <Alert>{conflict}</Alert>}
        </Card>
        <Card title="Shuttle">
          <Field as="select" label="Board at" value={stop} onChange={(e) => setStop(e.target.value)}>{SHUTTLE_STOPS.slice(1).map((s) => <option key={s}>{s}</option>)}</Field>
          <DetailRow label="Outbound" value={`${fmtTime(out)} · ${date ? `${seatsOut} seats left` : '—'}`} />
          <DetailRow label="Return" value={`${fmtTime(back)} · ${date ? `${seatsBack} seats left` : '—'}`} />
        </Card>
        <PageActions><Button to="/packages">Back to packages</Button><Button primary onClick={go}>Review package</Button></PageActions>
      </Columns>
    </Page>
  );
}

function ClassesShuttle({ pkg }) {
  const { state, setDraft } = useStore();
  const navigate = useNavigate();
  const open = state.classes.filter((c) => c.capacity > c.enrolled);
  const [classId, setClassId] = useState(open[0]?.id || '');
  const [places, setPlaces] = useState(1);
  const [stop, setStop] = useState(SHUTTLE_STOPS[1]);
  const [touched, setTouched] = useState(false);
  const c = state.classes.find((x) => x.id === classId);
  const fee = c ? state.fees.class[c.id] : 0;
  const out = c ? SHUTTLE_TIMES.filter((t) => t <= c.start - 30).pop() : null;
  const back = c ? SHUTTLE_TIMES.find((t) => t >= c.start + c.hours * 60) : null;
  const noShuttle = c && (out == null || back == null);
  const seats = c && !noShuttle ? Math.min(shuttleSeatsLeft(state.shuttleLoad, c.date, out), shuttleSeatsLeft(state.shuttleLoad, c.date, back)) : 0;
  const left = c ? c.capacity - c.enrolled : 0;
  const err = !c ? 'Choose a class.' : noShuttle ? 'No shuttle runs fit this class time.' : places > left ? `Only ${left} places left.` : places > seats ? `Only ${seats} shuttle seats left.` : places < 1 ? 'At least 1 place.' : null;
  const items = c ? [{ label: fee ? `${c.name} · ${places} × ${usd(fee)}` : `${c.name} · ${places} place${places > 1 ? 's' : ''}`, amount: fee * places }, { label: `Shuttle round trip · ${places} seats`, amount: 0 }] : [];
  const go = () => {
    setTouched(true);
    if (err) return focusFirstError();
    setDraft(draftBase(pkg, {
      date: c.date, start: c.start, timeLabel: fmtRange(c.start, c.hours),
      rows: [['Class', `${c.name} · ${fmtRange(c.start, c.hours)}`], ['Location', c.location], ['Places', String(places)], ['Shuttle out', `${fmtTime(out)} from ${stop}`], ['Shuttle back', `${fmtTime(back)} to ${stop}`]],
      items, total: fee * places, freeLabel: 'Reserve free package',
      meta: { classId: c.id, places, shuttle: [{ date: c.date, time: out, seats: places }, { date: c.date, time: back, seats: places }], timeLabel: fmtRange(c.start, c.hours) },
      next: [`Board at ${stop} at ${fmtTime(out)}.`, `What to bring: ${c.bring}`],
    }));
    navigate('/checkout');
  };
  return (
    <Page crumbs={[CRUMB, [pkg.name]]} title={pkg.name} intro={pkg.desc}>
      <Columns aside={<Summary title={pkg.name} date={c?.date} timeLabel={c && fmtRange(c.start, c.hours)} items={items} />}>
        <Card title="Choose a class">
          {state.classes.map((x) => {
            const full = x.capacity <= x.enrolled;
            return <Choice key={x.id} type="radio" name="cls" checked={classId === x.id} disabled={full} onChange={() => setClassId(x.id)}
              title={x.name} desc={full ? 'Full' : `${fmtDate(x.date)} · ${fmtRange(x.start, x.hours)} · ${x.capacity - x.enrolled} places left`} value={money(state.fees.class[x.id])} />;
          })}
          <Field label="Places" type="number" min={1} max={4} value={places} onChange={(e) => setPlaces(Number(e.target.value))} />
        </Card>
        <Card title="Shuttle">
          <Field as="select" label="Board at" value={stop} onChange={(e) => setStop(e.target.value)}>{SHUTTLE_STOPS.slice(1).map((s) => <option key={s}>{s}</option>)}</Field>
          {c && !noShuttle && <><DetailRow label="Outbound" value={`${fmtTime(out)} · ${seats} seats`} /><DetailRow label="Return" value={fmtTime(back)} /></>}
          {touched && err && <Alert>{err}</Alert>}
          {!touched && noShuttle && <Alert>No shuttle runs fit this class time. Pick another class.</Alert>}
        </Card>
        <PageActions><Button to="/packages">Back to packages</Button><Button primary onClick={go}>Review package</Button></PageActions>
      </Columns>
    </Page>
  );
}

function EventPackage({ pkg }) {
  const { state, setDraft } = useStore();
  const navigate = useNavigate();
  const venues = ROOMS.filter((r) => r.id !== 'quiet');
  const [roomId, setRoomId] = useState('hall');
  const [event, setEvent] = useState('');
  const [date, setDate] = useState('');
  const [start, setStart] = useState(17 * 60);
  const [hours, setHours] = useState(4);
  const [guests, setGuests] = useState(40);
  const [addons, setAddons] = useState(() => defaultAddons(40));
  const [touched, setTouched] = useState(false);
  const room = ROOMS.find((r) => r.id === roomId);
  const rate = state.fees.room[roomId];
  const conflict = date ? roomConflict(state.bookings, roomId, date, start, hours) : null;
  const tooSoon = date && daysFromToday(date) < CATERING_LEAD_DAYS;
  const eff = tooSoon ? { ...addons, catering: 'none' } : addons;
  const items = [{ label: `${room.name} · ${hours} h × ${usd(rate)}`, amount: rate * hours }, ...addonItems(eff, state.fees)];
  const total = items.reduce((s, i) => s + i.amount, 0);
  const errors = {
    date: !date ? 'Choose a date.' : null,
    event: !event ? 'Choose an event type.' : null,
    guests: !(guests >= 1) ? 'Enter guests.' : guests > room.capacity ? `${room.name} holds up to ${room.capacity}.` : null,
  };
  const go = () => {
    setTouched(true);
    if (Object.values(errors).some(Boolean) || conflict) return focusFirstError();
    setDraft(draftBase(pkg, {
      date, start, timeLabel: fmtRange(start, hours),
      rows: [['Venue', room.name], ['Event', event], ['Time', fmtRange(start, hours)], ['Guests', String(guests)], ...addonRows(eff)],
      items, total,
      meta: { roomId, hours, guests, equipment: eff.equipment, timeLabel: fmtRange(start, hours) },
      next: ['Our events coordinator will call within 2 days to confirm the setup.', 'Caterers arrive 1 hour before your start time.'],
    }));
    navigate('/checkout');
  };
  return (
    <Page crumbs={[CRUMB, [pkg.name]]} title="Plan your event" intro="Choose a venue, then add equipment and catering. One checkout for everything.">
      <Columns aside={<><Summary title={pkg.name} date={date} timeLabel={fmtRange(start, hours)} items={items} /><Note>Weddings, memorials and celebrations: we’ll set the room up for the event type you choose.</Note></>}>
        <Card title="Venue">
          {venues.map((r) => <Choice key={r.id} type="radio" name="venue" checked={roomId === r.id} onChange={() => { setRoomId(r.id); setEvent(''); }}
            title={r.name} desc={`Up to ${r.capacity} guests · good for ${r.suggested.slice(0, 3).join(', ').toLowerCase()}`} value={`${usd(state.fees.room[r.id])}/h`} />)}
        </Card>
        <Card title="Event type">
          <div className="row">{[...room.suggested, 'Other'].map((s) => <Button key={s} small selected={event === s} aria-pressed={event === s} onClick={() => setEvent(s)}>{s}</Button>)}</div>
          {touched && errors.event && <span className="field__error">{errors.event}</span>}
        </Card>
        <Card title="Date & time">
          <Calendar value={date} onChange={setDate} isDisabled={(iso) => (roomFullyBooked(state.bookings, roomId, iso) ? 'Fully booked' : false)} />
          {touched && errors.date && <span className="field__error">{errors.date}</span>}
          <div className="form-row form-row--3">
            <Field as="select" label="Start" value={start} onChange={(e) => setStart(Number(e.target.value))}>{START_TIMES.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</Field>
            <Field as="select" label="Length" value={hours} onChange={(e) => setHours(Number(e.target.value))}>{[2, 3, 4, 5, 6, 8].map((h) => <option key={h} value={h}>{h} hours</option>)}</Field>
            <Field label="Guests" type="number" min={1} value={guests} onChange={(e) => setGuests(Number(e.target.value))} error={touched ? errors.guests : null} />
          </div>
          {conflict && <Alert>{conflict}</Alert>}
        </Card>
        <AddOnSections addons={eff} setAddons={setAddons} date={date} guests={guests} />
        <PageActions><Button to="/packages">Back to packages</Button><Button primary onClick={go}>Review package · {usd(total)}</Button></PageActions>
      </Columns>
    </Page>
  );
}

function CareTransport({ pkg }) {
  const { state, user, setDraft } = useStore();
  const navigate = useNavigate();
  const rate = state.fees.caregiverRate;
  const fare = state.fees.rideFare;
  const [date, setDate] = useState('');
  const [start, setStart] = useState(9 * 60);
  const [hours, setHours] = useState(3);
  const [tasks, setTasks] = useState(['errands']);
  const [address, setAddress] = useState(user?.address || '');
  const [destination, setDestination] = useState('');
  const [appt, setAppt] = useState(10 * 60 + 30);
  const [pickup, setPickup] = useState(null);
  const [riders, setRiders] = useState(2);
  const [cg, setCg] = useState('');
  const [touched, setTouched] = useState(false);

  // Suggested pickups: arrive 15 minutes before the appointment, leaving after the caregiver has arrived.
  const suggestions = [appt - 45, appt - 30].filter((t) => t >= start + 30 && t <= start + hours * 60 - 30);
  const free = date ? CAREGIVERS.filter((c) => caregiverAvailable(state.bookings, c.id, date, start, hours)) : CAREGIVERS;
  const items = [{ label: `Home care · ${hours} h × ${usd(rate)}`, amount: hours * rate }, { label: `Linked ride · ${riders} rider${riders > 1 ? 's' : ''} × ${usd(fare)}`, amount: riders * fare }];
  const total = items.reduce((s, i) => s + i.amount, 0);
  const errors = {
    date: !date ? 'Choose a date.' : null,
    tasks: tasks.length === 0 ? 'Choose at least one service.' : null,
    address: !required(address) ? 'Enter the visit address.' : null,
    destination: !required(destination) ? 'Enter where the ride should go.' : null,
    pickup: suggestions.length === 0 ? 'The appointment must fall inside the visit so the caregiver can help you leave. Lengthen the visit or change the time.' : !suggestions.includes(pickup) ? 'Choose a suggested pickup time.' : null,
    cg: !cg ? 'Choose a caregiver.' : null,
  };
  const go = () => {
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return focusFirstError();
    const caregiver = CAREGIVERS.find((c) => c.id === cg);
    setDraft(draftBase(pkg, {
      date, start, timeLabel: fmtRange(start, hours),
      rows: [['Visit', `${fmtRange(start, hours)} with ${caregiver.name}`], ['Services', tasks.map((t) => CARE_SERVICES.find((s) => s.id === t).name).join(', ')], ['Address', address],
        ['Ride pickup', `${fmtTime(pickup)} from ${address}`], ['Appointment', `${fmtTime(appt)} at ${destination}`], ['Riders', String(riders)]],
      items, total,
      meta: { caregiverId: cg, hours, pickup: address, destination, riders, timeLabel: fmtRange(start, hours) },
      next: [`${caregiver.name} arrives at ${fmtTime(start)} and rides with you.`, `Your driver picks you up at ${fmtTime(pickup)}.`],
    }));
    navigate('/checkout');
  };
  const toggle = (id) => setTasks(tasks.includes(id) ? tasks.filter((t) => t !== id) : [...tasks, id]);

  return (
    <Page crumbs={[CRUMB, [pkg.name]]} title={pkg.name} intro="Book a home care visit and a ride to your appointment together. We suggest ride times that fit inside the visit.">
      <Columns aside={<Summary title={pkg.name} date={date} timeLabel={fmtRange(start, hours)} items={items} />}>
        <Card title="Home care visit">
          <Calendar value={date} onChange={(d) => { setDate(d); setCg(''); }} maxDays={60} />
          {touched && errors.date && <span className="field__error">{errors.date}</span>}
          <div className="form-row">
            <Field as="select" label="Visit start" value={start} onChange={(e) => { setStart(Number(e.target.value)); setPickup(null); setCg(''); }}>{Array.from({ length: 17 }, (_, i) => 8 * 60 + i * 30).map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</Field>
            <Field as="select" label="Length" value={hours} onChange={(e) => { setHours(Number(e.target.value)); setPickup(null); setCg(''); }}>{[2, 3, 4].map((h) => <option key={h} value={h}>{h} hours</option>)}</Field>
          </div>
          {CARE_SERVICES.map((s) => <Choice key={s.id} checked={tasks.includes(s.id)} onChange={() => toggle(s.id)} title={s.name} desc={s.desc} />)}
          {touched && errors.tasks && <span className="field__error">{errors.tasks}</span>}
          <Field label="Visit address" value={address} onChange={(e) => setAddress(e.target.value)} error={touched ? errors.address : null} />
        </Card>
        <Card title="Caregiver">
          {free.length === 0 && <Alert>No caregivers are free at this time. Try another time or date.</Alert>}
          {CAREGIVERS.map((c) => <Choice key={c.id} type="radio" name="cg" checked={cg === c.id} disabled={!free.includes(c)} onChange={() => setCg(c.id)} title={c.name} desc={free.includes(c) ? c.bio : 'Already booked at this time'} />)}
          {touched && errors.cg && <span className="field__error">{errors.cg}</span>}
        </Card>
        <Card title="Linked ride">
          <div className="form-row">
            <Field label="Appointment at" value={destination} onChange={(e) => setDestination(e.target.value)} error={touched ? errors.destination : null} placeholder="e.g. Community Health Clinic" />
            <Field as="select" label="Appointment time" value={appt} onChange={(e) => { setAppt(Number(e.target.value)); setPickup(null); }}>{Array.from({ length: 21 }, (_, i) => 8 * 60 + 30 + i * 30).map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}</Field>
          </div>
          <div className="field">
            <span className="label">Suggested pickup times</span>
            <div className="row">{suggestions.map((t) => <Button key={t} small selected={pickup === t} aria-pressed={pickup === t} onClick={() => setPickup(t)}>{fmtTime(t)}</Button>)}</div>
            {(touched || suggestions.length === 0) && errors.pickup && <span className="field__error">{errors.pickup}</span>}
          </div>
          <Field as="select" label="Riders" value={riders} onChange={(e) => setRiders(Number(e.target.value))}>
            <option value={1}>1 · just me</option><option value={2}>2 · me and my caregiver</option>
          </Field>
        </Card>
        <PageActions><Button to="/packages">Back to packages</Button><Button primary onClick={go}>Review package · {usd(total)}</Button></PageActions>
      </Columns>
    </Page>
  );
}
