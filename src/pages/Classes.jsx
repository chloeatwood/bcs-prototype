// Volunteer-led classes (WBS 1.4): catalog, schedule, enrollment with capacity and waitlist.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { fmtDate, fmtRange, money, usd, focusFirstError } from '../lib/util.js';
import Calendar from '../ui/Calendar.jsx';
import { Button, Card, Columns, DetailRow, Divider, Empty, FeePill, Field, Note, Page, PageActions, Pill } from '../ui/ui.jsx';

export function ClassCatalog() {
  const { state } = useStore();
  const [date, setDate] = useState('');
  const [topic, setTopic] = useState('All topics');
  const classDates = new Set(state.classes.map((c) => c.date));
  const topics = ['All topics', ...new Set(state.classes.map((c) => c.topic))];
  const list = state.classes.filter((c) => (!date || c.date === date) && (topic === 'All topics' || c.topic === topic));

  return (
    <Page crumbs={[['Classes']]} title="Learn something, together" intro="Volunteer-led classes for every level. Free classes are marked Free; fees cover materials.">
      <Columns
        left
        aside={
          <>
            <Card title="Find a class">
              <Calendar value={date} onChange={setDate} label="Class dates" isDisabled={(iso) => (classDates.has(iso) ? false : 'No classes')} />
              {date && <Button small onClick={() => setDate('')}>Show all dates</Button>}
              <Field as="select" label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {topics.map((t) => <option key={t}>{t}</option>)}
              </Field>
            </Card>
            <Card summary title="Share what you know">
              <p className="small">Teach a class you love. We’ll help with space and supplies.</p>
              <Button to="/volunteer/teach" block>Volunteer to teach</Button>
            </Card>
          </>
        }
      >
        <div className="spread"><h3 style={{ fontSize: 21 }}>{date ? fmtDate(date) : 'Upcoming classes'}</h3><span className="muted">{list.length} session{list.length === 1 ? '' : 's'}</span></div>
        {list.length === 0 && <Empty action={<Button onClick={() => { setDate(''); setTopic('All topics'); }}>Clear filters</Button>}>No classes match these filters.</Empty>}
        {list.map((c) => {
          const left = c.capacity - c.enrolled;
          return (
            <Card key={c.id} title={c.name}>
              <div className="row">
                <FeePill amount={state.fees.class[c.id]} />
                <Pill kind="muted">{c.level}</Pill>
                {left > 0 ? <Pill>{left} of {c.capacity} places left</Pill> : <Pill kind="warn">Full · waitlist open</Pill>}
              </div>
              <p>{c.desc}</p>
              <DetailRow label="When" value={`${fmtDate(c.date)} · ${fmtRange(c.start, c.hours)}`} />
              <DetailRow label="Where" value={c.location} />
              <div><Button primary to={`/classes/${c.id}`}>{left > 0 ? 'View class & enroll' : 'View class & join waitlist'}</Button></div>
            </Card>
          );
        })}
      </Columns>
    </Page>
  );
}

export function ClassDetails() {
  const { id } = useParams();
  const { state, setDraft } = useStore();
  const navigate = useNavigate();
  const c = state.classes.find((x) => x.id === id);
  const [places, setPlaces] = useState(1);
  const [ack, setAck] = useState(false);
  const [touched, setTouched] = useState(false);
  if (!c) return <Page title="Class not found"><Button to="/classes">Back to class catalog</Button></Page>;

  const fee = state.fees.class[c.id];
  const left = c.capacity - c.enrolled;
  const full = left <= 0;
  const total = full ? 0 : fee * places;
  const placesError = !full && (places < 1 || places > left) ? `Only ${left} place${left === 1 ? '' : 's'} left.` : null;

  const go = () => {
    setTouched(true);
    if (placesError || !ack) return focusFirstError();
    setDraft({
      type: full ? 'waitlist' : 'class', refType: full ? 'waitlist' : 'class', status: full ? 'Waitlisted' : 'Confirmed',
      title: c.name, date: c.date, start: c.start, timeLabel: fmtRange(c.start, c.hours), noun: 'class',
      rows: [['Class', c.name], ['Time', fmtRange(c.start, c.hours)], ['Location', c.location], ['Instructor', c.instructor], ['Places', String(places)]],
      items: full ? [{ label: 'Waitlist place', amount: 0 }] : [{ label: fee ? `${c.name} · ${places} × ${usd(fee)}` : `${c.name} · ${places} place${places > 1 ? 's' : ''}`, amount: total }],
      total,
      meta: { classId: c.id, places, timeLabel: fmtRange(c.start, c.hours) },
      back: `/classes/${c.id}`, backLabel: 'Back to class',
      crumbs: [['Classes', '/classes'], [c.name, `/classes/${c.id}`], ['Review']],
      reviewTitle: full ? 'Join the waitlist' : 'Review your enrollment', summaryTitle: full ? 'Waitlist summary' : 'Enrollment summary',
      freeLabel: full ? 'Join waitlist' : 'Reserve my free place',
      next: [`What to bring: ${c.bring}`, `Arrive 10 minutes early at the ${c.location}.`],
    });
    navigate('/checkout');
  };

  return (
    <Page crumbs={[['Classes', '/classes'], [c.name]]} title={c.name} intro={c.desc}>
      <Columns
        aside={
          <>
            <Card summary title="Enrollment summary">
              <span><Pill>{c.name}</Pill></span>
              <p>{fmtDate(c.date)}<br />{fmtRange(c.start, c.hours)}</p>
              <Divider />
              <DetailRow label={`${places} place${places > 1 ? 's' : ''} × ${money(fee)}`} value={full ? '—' : money(total)} />
              <Divider />
              <DetailRow total label="Total" value={full ? 'Waitlist' : money(total)} />
              <p className="small">{fee ? 'The fee covers materials and is paid online.' : 'This class is free.'}</p>
            </Card>
            <Note>Can’t make it? Cancel from My account so someone on the waitlist can take your place.</Note>
          </>
        }
      >
        <Card title="Class details">
          <div className="row"><Pill kind="muted">{c.level}</Pill><FeePill amount={fee} />{full ? <Pill kind="warn">Full · {c.waitlist || 0} on waitlist</Pill> : <Pill>{left} places left</Pill>}</div>
          <DetailRow label="Date" value={fmtDate(c.date)} />
          <DetailRow label="Time" value={fmtRange(c.start, c.hours)} />
          <DetailRow label="Location" value={c.location} />
          <DetailRow label="Instructor" value={c.instructor} />
          <DetailRow label="What to bring" value={c.bring} />
        </Card>
        <Card title={full ? 'Join the waitlist' : 'Enrollment'}>
          {full && <p>This session is full. Join the waitlist and we’ll email you if a place opens.</p>}
          <Field label="Places (adults)" type="number" min={1} max={full ? 4 : left} value={places} onChange={(e) => setPlaces(Number(e.target.value))} error={touched ? placesError : null} />
          <label className="check">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
            <span>I understand classes are led by volunteers and may be rescheduled with notice.</span>
          </label>
          {touched && !ack && <span className="field__error">Please confirm to continue.</span>}
        </Card>
        <PageActions>
          <Button to="/classes">Back to class catalog</Button>
          <Button primary onClick={go}>{full ? 'Join waitlist' : fee ? `Continue to payment · ${usd(total)}` : 'Reserve my free place'}</Button>
        </PageActions>
      </Columns>
    </Page>
  );
}
