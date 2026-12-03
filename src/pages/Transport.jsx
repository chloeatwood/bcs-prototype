// Shuttle & rides (WBS 2.2): on-demand rides (paid online) and the free neighborhood shuttle.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SHUTTLE_STOPS, SHUTTLE_TIMES } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { shuttleSeatsLeft } from '../lib/availability.js';
import { fmtDate, fmtTime, nowMinutes, required, todayISO, usd, weekday, focusFirstError } from '../lib/util.js';
import Calendar from '../ui/Calendar.jsx';
import { Alert, Button, Card, Check, Choice, Columns, DetailRow, Divider, FeePill, Field, Note, Page, PageActions, Pill } from '../ui/ui.jsx';

export function TransportChoice() {
  const { state } = useStore();
  return (
    <Page crumbs={[['Shuttles & rides']]} title="A way to get where you need to go" intro="Book a door-to-door ride or hop on the free neighborhood shuttle.">
      <div className="grid-2">
        <Card title="On-demand ride">
          <div className="row"><FeePill amount={state.fees.rideFare} suffix=" per rider" /><Pill kind="muted">Now or scheduled</Pill></div>
          <p>A volunteer driver picks you up at your door. Step-free vehicles available. Paid online when you book.</p>
          <Button primary block to="/transport/ride">Request a ride</Button>
        </Card>
        <Card title="Regular shuttle">
          <div className="row"><FeePill amount={0} /><Pill kind="muted">Hourly, Mon–Sat</Pill></div>
          <p>The neighborhood loop stops at the library, health clinic, Fresh Market and more, every hour from 9 AM to 4 PM.</p>
          <Button primary block to="/transport/shuttle">View shuttle timetable</Button>
        </Card>
      </div>
      <div className="stack" style={{ marginTop: 24 }}>
        <Card summary title="Volunteer as a driver">
          <div className="spread"><p>Have a safe car and a few hours a month? Help a neighbor get there.</p><Button to="/volunteer/drive">Apply to drive</Button></div>
        </Card>
        <Note>Track or cancel your rides any time from My account.</Note>
      </div>
    </Page>
  );
}

const RIDE_TIMES = Array.from({ length: (20 - 7) * 4 + 1 }, (_, i) => 7 * 60 + i * 15);
const nextSlot = () => Math.ceil((nowMinutes() + 30) / 15) * 15;

export function RideRequest() {
  const { state, user, setDraft } = useStore();
  const navigate = useNavigate();
  const [when, setWhen] = useState('later');
  const [date, setDate] = useState('');
  const [time, setTime] = useState(9 * 60 + 30);
  const [f, setF] = useState({ pickup: user?.address || '', destination: '', riders: 1, aid: 'None', stepFree: false, notes: '' });
  const [touched, setTouched] = useState(false);
  const fare = state.fees.rideFare;
  const now = nextSlot();
  const nowOk = now >= 7 * 60 && now <= 20 * 60;

  const effDate = when === 'now' ? todayISO() : date;
  const effTime = when === 'now' ? now : time;
  const errors = {
    pickup: !required(f.pickup) ? 'Enter a pickup address.' : null,
    destination: !required(f.destination) ? 'Enter a destination.' : f.destination.trim().toLowerCase() === f.pickup.trim().toLowerCase() ? 'Destination must be different from pickup.' : null,
    riders: f.riders < 1 || f.riders > 4 ? 'Rides carry 1–4 passengers.' : null,
    date: when === 'later' && !date ? 'Choose a date.' : null,
    time: when === 'later' && date === todayISO() && time < nowMinutes() + 60 ? 'Same-day scheduled rides need at least 1 hour’s notice. Choose “Ride now” instead.' : when === 'now' && !nowOk ? 'Rides run 7:00 AM–8:00 PM. Schedule one for later.' : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  const go = () => {
    setTouched(true);
    if (!valid) return focusFirstError();
    const access = [f.aid !== 'None' && f.aid, f.stepFree && 'Step-free vehicle'].filter(Boolean).join(', ') || 'None';
    setDraft({
      type: 'ride', title: 'On-demand ride', date: effDate, start: effTime, noun: 'ride',
      rows: [['When', when === 'now' ? `Now · pickup around ${fmtTime(effTime)}` : fmtTime(effTime)], ['Pickup', f.pickup], ['Destination', f.destination], ['Passengers', String(f.riders)], ['Accessibility', access], ...(f.notes ? [['Notes for driver', f.notes]] : [])],
      items: [{ label: `On-demand ride · ${f.riders} rider${f.riders > 1 ? 's' : ''} × ${usd(fare)}`, amount: f.riders * fare }],
      total: f.riders * fare,
      meta: { pickup: f.pickup, destination: f.destination, riders: f.riders, hours: 1 },
      back: '/transport/ride', backLabel: 'Back to ride details',
      crumbs: [['Shuttles & rides', '/transport'], ['On-demand ride', '/transport/ride'], ['Review']],
      reviewTitle: 'Review your ride', summaryTitle: 'Your ride',
      next: ['Your driver will call when they are 10 minutes away.', 'Wait at the pickup address with your reference number.'],
    });
    navigate('/checkout');
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <Page crumbs={[['Shuttles & rides', '/transport'], ['On-demand ride']]} title="Plan your on-demand ride" intro="Tell us where and when. We’ll match you with a volunteer driver.">
      <Columns
        aside={
          <Card summary title="Estimated fare">
            <DetailRow label={`${f.riders} rider${f.riders > 1 ? 's' : ''} × ${usd(fare)}`} value={usd(f.riders * fare)} />
            <Divider />
            <DetailRow total label="Total" value={usd(f.riders * fare)} />
            <p className="small">Paid online at checkout. No cash needed on the day.</p>
          </Card>
        }
      >
        <Card title="When do you need a ride?">
          <Choice type="radio" name="when" checked={when === 'now'} onChange={() => setWhen('now')} title="Ride now" desc={nowOk ? `Pickup in about 30 minutes (around ${fmtTime(now)})` : 'Not available right now — rides run 7 AM–8 PM'} disabled={!nowOk} />
          <Choice type="radio" name="when" checked={when === 'later'} onChange={() => setWhen('later')} title="Schedule ahead" desc="Book up to 60 days ahead" />
          {when === 'later' && (
            <>
              <Calendar value={date} onChange={setDate} maxDays={60} />
              {touched && errors.date && <span className="field__error">{errors.date}</span>}
              <Field as="select" label="Pickup time" value={time} onChange={(e) => setTime(Number(e.target.value))} error={touched ? errors.time : null}>
                {RIDE_TIMES.map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}
              </Field>
              {date && !errors.time && <Pill kind="free">Pickup available {fmtDate(date)} at {fmtTime(time)}</Pill>}
            </>
          )}
          {when === 'now' && touched && errors.time && <Alert>{errors.time}</Alert>}
        </Card>
        <Card title="Route">
          <Field label="Pickup address" value={f.pickup} onChange={set('pickup')} error={touched ? errors.pickup : null} placeholder="e.g. 24 Oak Street" autoComplete="street-address" />
          <Field label="Destination" value={f.destination} onChange={set('destination')} error={touched ? errors.destination : null} placeholder="e.g. Community Health Clinic" />
        </Card>
        <Card title="Passengers & accessibility">
          <div className="form-row">
            <Field label="Passengers" type="number" min={1} max={4} value={f.riders} onChange={(e) => setF({ ...f, riders: Number(e.target.value) })} error={touched ? errors.riders : null} />
            <Field as="select" label="Mobility aid" value={f.aid} onChange={set('aid')}>
              {['None', 'Cane or walker', 'Folding wheelchair', 'Wheelchair (needs ramp)'].map((o) => <option key={o}>{o}</option>)}
            </Field>
          </div>
          <Check checked={f.stepFree} onChange={(stepFree) => setF({ ...f, stepFree })}>I need a step-free vehicle.</Check>
          <Field as="textarea" label="Notes for the driver (optional)" value={f.notes} onChange={set('notes')} maxLength={300} />
        </Card>
        <PageActions>
          <Button to="/transport">Back to transport options</Button>
          <Button primary onClick={go}>Find ride & review</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}

export function ShuttleTimetable() {
  const { state, setDraft } = useStore();
  const navigate = useNavigate();
  const [date, setDate] = useState('');
  const [time, setTime] = useState(null);
  const [ret, setRet] = useState('');
  const [from, setFrom] = useState(SHUTTLE_STOPS[0]);
  const [to, setTo] = useState(SHUTTLE_STOPS[3]);
  const [seats, setSeats] = useState(1);
  const [touched, setTouched] = useState(false);
  const isToday = date === todayISO();
  const left = (t) => shuttleSeatsLeft(state.shuttleLoad, date, t);
  const past = (t) => isToday && t <= nowMinutes();

  const errors = {
    date: !date ? 'Choose a date.' : null,
    time: !time ? 'Choose a departure.' : null,
    stops: from === to ? 'Choose two different stops.' : null,
    seats: time && (seats < 1 || seats > left(time)) ? `Only ${left(time)} seats left on this run.` : null,
    ret: ret && time && Number(ret) <= time ? 'Return must be after your outbound trip.' : ret && seats > left(Number(ret)) ? 'Not enough seats on that return run.' : null,
  };
  const go = () => {
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return focusFirstError();
    const legs = [{ date, time, seats }, ...(ret ? [{ date, time: Number(ret), seats }] : [])];
    setDraft({
      type: 'shuttle', title: 'Neighborhood shuttle', date, start: time, noun: 'shuttle trip',
      rows: [['Outbound', `${fmtTime(time)} · ${from} → ${to}`], ['Return', ret ? `${fmtTime(Number(ret))} · ${to} → ${from}` : 'No return trip'], ['Seats', String(seats)]],
      items: [{ label: `Shuttle seat${seats > 1 ? 's' : ''} × ${seats}${ret ? ' · round trip' : ''}`, amount: 0 }],
      total: 0, meta: { shuttle: legs, from, to },
      back: '/transport/shuttle', backLabel: 'Back to timetable', freeLabel: 'Reserve my seat',
      crumbs: [['Shuttles & rides', '/transport'], ['Shuttle timetable', '/transport/shuttle'], ['Review']],
      reviewTitle: 'Review your shuttle trip', summaryTitle: 'Your shuttle trip',
      next: [`Board at ${from} a few minutes before ${fmtTime(time)}.`, 'Show your reference number to the driver.'],
    });
    navigate('/checkout');
  };

  return (
    <Page crumbs={[['Shuttles & rides', '/transport'], ['Shuttle timetable']]} title="Neighborhood loop timetable" intro="Free hourly shuttle, Monday to Saturday. Reserve a seat so we know you’re coming.">
      <Columns
        left
        aside={
          <Card title="Plan your trip">
            <Calendar value={date} onChange={(d) => { setDate(d); setTime(null); setRet(''); }} maxDays={60} isDisabled={(iso) => (weekday(iso) === 0 ? 'No Sunday service' : false)} />
            {touched && errors.date && <span className="field__error">{errors.date}</span>}
            <Field as="select" label="Board at" value={from} onChange={(e) => setFrom(e.target.value)}>{SHUTTLE_STOPS.map((s) => <option key={s}>{s}</option>)}</Field>
            <Field as="select" label="Travel to" value={to} onChange={(e) => setTo(e.target.value)} error={touched ? errors.stops : null}>{SHUTTLE_STOPS.map((s) => <option key={s}>{s}</option>)}</Field>
            <Field label="Seats" type="number" min={1} max={4} value={seats} onChange={(e) => setSeats(Number(e.target.value))} error={touched ? errors.seats : null} />
          </Card>
        }
      >
        <Card title={date ? `Departures · ${fmtDate(date)}` : 'Departures'}>
          {!date ? (
            <p>Choose a date to see seats on each run.</p>
          ) : (
            <table className="table">
              <thead><tr><th scope="col">Departs</th><th scope="col">Route</th><th scope="col">Seats left</th><th scope="col"><span className="sr-only">Select</span></th></tr></thead>
              <tbody>
                {SHUTTLE_TIMES.map((t) => {
                  const l = left(t);
                  const off = l <= 0 || past(t);
                  return (
                    <tr key={t} className={`${off ? 'is-disabled' : ''} ${time === t ? 'is-selected' : ''}`}>
                      <td>{fmtTime(t)}</td>
                      <td>Neighborhood loop</td>
                      <td>{past(t) ? <Pill kind="muted">Departed</Pill> : l <= 0 ? <Pill kind="error">Full · no seats</Pill> : <Pill kind={l <= 3 ? 'warn' : undefined}>{l} seats</Pill>}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Button small selected={time === t} disabled={off} aria-pressed={time === t} onClick={() => setTime(t)}>{time === t ? 'Selected' : 'Select'}</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {touched && date && errors.time && <span className="field__error">{errors.time}</span>}
        </Card>
        {time && (
          <Card title="Return trip (optional)">
            <Field as="select" label="Return departure" value={ret} onChange={(e) => setRet(e.target.value)} error={touched ? errors.ret : null}>
              <option value="">No return trip</option>
              {SHUTTLE_TIMES.filter((t) => t > time && left(t) > 0).map((t) => <option key={t} value={t}>{fmtTime(t)} · {left(t)} seats</option>)}
            </Field>
          </Card>
        )}
        <Card title="Route & stops">
          <p className="small">{SHUTTLE_STOPS.join(' → ')} → back to Community Center. About 45 minutes per loop.</p>
        </Card>
        <PageActions>
          <Button to="/transport">Back to transport options</Button>
          <Button primary onClick={go}>Review selected shuttle</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}
