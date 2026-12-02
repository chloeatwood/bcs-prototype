// Home care (WBS 2.1): catalog, request, caregiver selection, then shared checkout.
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CAREGIVERS, CARE_SERVICES } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { anyCaregiverFree, caregiverAvailable } from '../lib/availability.js';
import { fmtDate, fmtRange, fmtTime, nowMinutes, required, todayISO, usd, focusFirstError } from '../lib/util.js';
import Calendar from '../ui/Calendar.jsx';
import { Alert, Button, Card, Choice, Columns, DetailRow, Divider, Empty, FeePill, Field, Note, Page, PageActions, Pill } from '../ui/ui.jsx';

const STEPS = { steps: ['Request', 'Caregiver', 'Payment'] };
const CARE_TIMES = Array.from({ length: 21 }, (_, i) => 8 * 60 + i * 30); // 8:00 AM – 6:00 PM

export function CareCatalog() {
  const { state } = useStore();
  return (
    <Page crumbs={[['Home care']]} title="A little support at home" intro="Trained caregivers for companionship, meals and everyday tasks. Choose your services on the next step.">
      <div className="grid-2">
        {CARE_SERVICES.map((s) => (
          <Card key={s.id} title={s.name}>
            <div className="row"><FeePill amount={state.fees.caregiverRate} suffix="/h" /></div>
            <p>{s.desc}</p>
            <p className="small"><strong>Accessibility:</strong> {s.access}</p>
          </Card>
        ))}
      </div>
      <div className="stack" style={{ marginTop: 24 }}>
        <PageActions>
          <Button to="/volunteer/care">Volunteer as a caregiver</Button>
          <Button primary to="/care/request">Request a visit</Button>
        </PageActions>
      </div>
    </Page>
  );
}

export function CareRequest() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state, user } = useStore();
  const rate = state.fees.caregiverRate;
  const [f, setF] = useState({
    date: params.get('date') || '',
    start: Number(params.get('start') || 10 * 60),
    hours: Number(params.get('hours') || 2),
    tasks: params.get('tasks') ? params.get('tasks').split(',') : [],
    address: params.get('address') || user?.address || '',
    needs: params.get('needs') || '',
    access: params.get('access') || '',
  });
  const [touched, setTouched] = useState(false);
  const noneFree = f.date && !anyCaregiverFree(state.bookings, f.date, f.start, f.hours);
  const errors = {
    date: !f.date ? 'Choose a date.' : null,
    start: f.date === todayISO() && f.start < nowMinutes() + 120 ? 'Same-day visits need at least 2 hours’ notice.' : null,
    tasks: f.tasks.length === 0 ? 'Choose at least one service.' : null,
    address: !required(f.address) ? 'Enter the address for the visit.' : null,
  };
  const valid = Object.values(errors).every((e) => !e) && !noneFree;
  const toggle = (id) => setF({ ...f, tasks: f.tasks.includes(id) ? f.tasks.filter((t) => t !== id) : [...f.tasks, id] });
  const go = () => {
    setTouched(true);
    if (!valid) return focusFirstError();
    navigate(`/care/caregiver?${new URLSearchParams({ ...f, tasks: f.tasks.join(',') })}`);
  };

  return (
    <Page crumbs={[['Home care', '/care'], ['Request']]} progress={{ ...STEPS, current: 0 }} title="Request a home care visit" intro="Tell us when and what you need. You’ll pick an available caregiver next.">
      <Columns
        aside={
          <>
            <Card summary title="Visit summary">
              <p>{f.date ? fmtDate(f.date) : 'Choose a date'}<br />{fmtRange(f.start, f.hours)}</p>
              <Divider />
              <DetailRow label={`${f.hours} hour${f.hours > 1 ? 's' : ''} × ${usd(rate)}`} value={usd(f.hours * rate)} />
              <Divider />
              <DetailRow total label="Estimated total" value={usd(f.hours * rate)} />
            </Card>
            <Note>Visits are 1–4 hours, 8 AM to 6 PM, every day.</Note>
          </>
        }
      >
        <Card title="Date & time">
          <Calendar value={f.date} onChange={(date) => setF({ ...f, date })} maxDays={60} />
          {touched && errors.date && <span className="field__error">{errors.date}</span>}
          <div className="form-row">
            <Field as="select" label="Start time" value={f.start} onChange={(e) => setF({ ...f, start: Number(e.target.value) })} error={touched ? errors.start : null}>
              {CARE_TIMES.filter((t) => t + f.hours * 60 <= 18 * 60 || t === f.start).map((t) => <option key={t} value={t}>{fmtTime(t)}</option>)}
            </Field>
            <Field as="select" label="Duration" value={f.hours} onChange={(e) => setF({ ...f, hours: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((h) => <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''}</option>)}
            </Field>
          </div>
          {noneFree && <Alert>No caregivers are free {fmtRange(f.start, f.hours)} on {fmtDate(f.date)}. Try another time or date.</Alert>}
        </Card>
        <Card title="Services">
          {CARE_SERVICES.map((s) => <Choice key={s.id} checked={f.tasks.includes(s.id)} onChange={() => toggle(s.id)} title={s.name} desc={s.desc} />)}
          {touched && errors.tasks && <span className="field__error">{errors.tasks}</span>}
        </Card>
        <Card title="Where & what we should know">
          <Field label="Visit address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} error={touched ? errors.address : null} autoComplete="street-address" />
          <Field as="textarea" label="Care needs (optional)" value={f.needs} maxLength={500} onChange={(e) => setF({ ...f, needs: e.target.value })} hint={`${f.needs.length}/500`} />
          <Field label="Accessibility notes (optional)" value={f.access} onChange={(e) => setF({ ...f, access: e.target.value })} placeholder="e.g. uses a walker; side door is step-free" />
        </Card>
        <PageActions>
          <Button to="/care">Back to home care</Button>
          <Button primary onClick={go}>Find available caregivers</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}

export function CaregiverSelect() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state, setDraft } = useStore();
  const [pick, setPick] = useState('');
  const date = params.get('date');
  if (!date) return <Page title="Start your request first"><Button to="/care/request">Request a visit</Button></Page>;
  const start = Number(params.get('start'));
  const hours = Number(params.get('hours'));
  const tasks = params.get('tasks').split(',');
  const rate = state.fees.caregiverRate;
  const back = `/care/request?${params}`;
  const avail = (c) => caregiverAvailable(state.bookings, c.id, date, start, hours);
  const taskNames = tasks.map((t) => CARE_SERVICES.find((s) => s.id === t).name).join(', ');

  const go = () => {
    const cg = CAREGIVERS.find((c) => c.id === pick);
    setDraft({
      type: 'care', title: 'Home care visit', date, start, timeLabel: fmtRange(start, hours), noun: 'visit',
      rows: [['Caregiver', `${cg.name} · ${cg.phone}`], ['Services', taskNames], ['Time', fmtRange(start, hours)], ['Address', params.get('address')],
        ...(params.get('needs') ? [['Care needs', params.get('needs')]] : []), ...(params.get('access') ? [['Accessibility', params.get('access')]] : [])],
      items: [{ label: `Home care · ${hours} hour${hours > 1 ? 's' : ''} × ${usd(rate)}`, amount: hours * rate }],
      total: hours * rate,
      meta: { caregiverId: cg.id, hours, tasks, timeLabel: fmtRange(start, hours) },
      back: `/care/caregiver?${params}`, backLabel: 'Back to caregiver selection',
      crumbs: [['Home care', '/care'], ['Request', back], ['Payment']], progress: { ...STEPS, current: 2 },
      reviewTitle: 'Review your home care visit', summaryTitle: 'Visit summary',
      next: [`${cg.name} will call the day before to introduce themselves.`, 'Family members can see visit status and notes from My account.'],
    });
    navigate('/checkout');
  };

  return (
    <Page crumbs={[['Home care', '/care'], ['Request', back], ['Caregiver']]} progress={{ ...STEPS, current: 1 }} title="Choose your caregiver" intro={`Available caregivers for ${fmtDate(date)}, ${fmtRange(start, hours)}.`}>
      <Columns
        aside={
          <Card summary title="Visit summary">
            <span><Pill>{pick ? CAREGIVERS.find((c) => c.id === pick).name : 'Not selected'}</Pill></span>
            <p>{fmtDate(date)}<br />{fmtRange(start, hours)}<br />{taskNames}</p>
            <Divider />
            <DetailRow total label="Total" value={usd(hours * rate)} />
          </Card>
        }
      >
        <Card title="Caregivers">
          {CAREGIVERS.every((c) => !avail(c)) && <Empty action={<Button to={back}>Change date or time</Button>}>No caregivers are free at this time.</Empty>}
          {CAREGIVERS.map((c) => (
            <Choice key={c.id} type="radio" name="cg" checked={pick === c.id} disabled={!avail(c)} onChange={() => setPick(c.id)}
              title={c.name} desc={avail(c) ? `${c.bio} Speaks ${c.langs}.` : 'Already booked at this time'} value={avail(c) ? `${usd(rate)}/h` : 'Unavailable'} />
          ))}
        </Card>
        <PageActions>
          <Button to={back}>Back to request</Button>
          <Button primary disabled={!pick} onClick={go}>{pick ? 'Continue to payment' : 'Select a caregiver'}</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}
