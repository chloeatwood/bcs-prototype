// Volunteer sign-up (WBS 3.2.1): role-specific forms for teaching, driving and caregiving.
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CARE_SERVICES } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { fmtDate, isEmail, isPhone, required, todayISO, focusFirstError } from '../lib/util.js';
import { Button, Card, Check, Choice, Columns, ConfirmNotice, DetailRow, Field, Note, Page, PageActions, StatusPill, Mock } from '../ui/ui.jsx';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const ROLE_NAMES = { teach: 'Class instructor', driver: 'Volunteer driver', care: 'Volunteer caregiver' };

export function VolunteerHub() {
  return (
    <Page crumbs={[['Volunteer']]} title="Share your time with neighbors" intro="Pick how you’d like to help. Every application is reviewed by our staff before your first assignment.">
      <div className="grid-3">
        <Card title="Teach a class"><p>Lead a class in something you love: language, arts, cooking and more.</p><Button primary block to="/volunteer/teach">Volunteer to teach</Button></Card>
        <Card title="Drive"><p>Give rides to appointments and errands, or drive the neighborhood shuttle.</p><Button primary block to="/volunteer/drive">Apply to drive</Button></Card>
        <Card title="Offer care"><p>Visit neighbors at home for companionship, meals and light tasks.</p><Button primary block to="/volunteer/care">Volunteer as a caregiver</Button></Card>
      </div>
      <div style={{ marginTop: 24 }}><Note>Already volunteering? Sign in and open My account to see your assignments.</Note></div>
    </Page>
  );
}

function useVolunteerForm(initial) {
  const { user } = useStore();
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', days: [], timeOfDay: 'Any time', consent: false, ...initial });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggleIn = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] });
  const baseErrors = () => ({
    name: !required(f.name) ? 'Enter your full name.' : null,
    email: !isEmail(f.email) ? 'Enter a valid email address.' : null,
    phone: !isPhone(f.phone) ? 'Enter a 10-digit phone number.' : null,
    days: f.days.length === 0 ? 'Choose at least one day.' : null,
    consent: !f.consent ? 'Your consent is required to apply.' : null,
  });
  return { f, setF, set, toggleIn, baseErrors };
}

function ContactAndAvailability({ f, set, toggleIn, errors }) {
  return (
    <>
      <Card title="Contact details">
        <Field label="Full name" value={f.name} onChange={set('name')} error={errors.name} autoComplete="name" />
        <div className="form-row">
          <Field label="Email" type="email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" />
          <Field label="Phone" type="tel" value={f.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
        </div>
      </Card>
      <Card title="Availability">
        <div className="field">
          <span className="label">Days you can usually help</span>
          <div className="row">
            {DAYS.map((d) => <Button key={d} small selected={f.days.includes(d)} aria-pressed={f.days.includes(d)} onClick={() => toggleIn('days', d)}>{d}</Button>)}
          </div>
          {errors.days && <span className="field__error">{errors.days}</span>}
        </div>
        <Field as="select" label="Time of day" value={f.timeOfDay} onChange={set('timeOfDay')}>
          {['Any time', 'Mornings', 'Afternoons', 'Evenings'].map((o) => <option key={o}>{o}</option>)}
        </Field>
      </Card>
    </>
  );
}

function Shell({ role, title, intro, children, errors, onSubmit, f, setF, set, toggleIn, consentText }) {
  return (
    <Page crumbs={[['Volunteer', '/volunteer'], [ROLE_NAMES[role]]]} title={title} intro={intro}>
      <Columns
        aside={
          <>
            <Card summary title="Application">
              <span><StatusPill status="Pending review" /></span>
              <p className="small">Not yet submitted. After you apply, our staff review your details and run the checks below. Most reviews take 3–5 days.</p>
            </Card>
            <Note>You can volunteer in more than one role. Submit a separate application for each.</Note>
          </>
        }
      >
        <form noValidate onSubmit={onSubmit} className="stack">
          <ContactAndAvailability f={f} set={set} toggleIn={toggleIn} errors={errors} />
          {children}
          <Card title="Screening consent" actions={<Mock what="Background and reference checks are not actually run" />}>
            <Check checked={f.consent} onChange={(consent) => setF({ ...f, consent })} error={errors.consent}>{consentText}</Check>
          </Card>
          <PageActions>
            <Button to="/volunteer">Back to volunteering</Button>
            <button className="btn btn--primary" type="submit">Submit for review</button>
          </PageActions>
        </form>
      </Columns>
    </Page>
  );
}

const useSubmit = (role, f, errors, setShow, details) => {
  const { submitVolunteer } = useStore();
  const navigate = useNavigate();
  return (e) => {
    e.preventDefault();
    setShow(true);
    if (Object.values(errors).some(Boolean)) return focusFirstError();
    const ref = submitVolunteer({
      role, name: f.name, email: f.email, phone: f.phone,
      details: [['Availability', `${f.days.join(', ')} · ${f.timeOfDay}`], ...details()],
    });
    navigate(`/volunteer/submitted/${ref}`);
  };
};

export function VolunteerTeach() {
  const { state } = useStore();
  const form = useVolunteerForm({ classChoice: 'new', className: '', description: '', qualifications: '' });
  const { f, set } = form;
  const [show, setShow] = useState(false);
  const errors = {
    ...form.baseErrors(),
    className: f.classChoice === 'new' && !required(f.className) ? 'Name the class you’d like to teach.' : null,
    description: f.description.trim().length < 20 ? 'Describe the class in at least 20 characters.' : null,
    qualifications: !required(f.qualifications) ? 'Tell us about your experience.' : null,
  };
  const onSubmit = useSubmit('teach', f, errors, setShow, () => [
    ['Class', f.classChoice === 'new' ? `${f.className} (new)` : state.classes.find((c) => c.id === f.classChoice)?.name],
    ['Description', f.description], ['Qualifications', f.qualifications],
  ]);
  const shown = show ? errors : {};
  return (
    <Shell role="teach" title="Share what you know" intro="Teach an existing class or propose a new one." errors={shown} onSubmit={onSubmit} {...form}
      consentText="I agree to reference and suitability checks before teaching.">
      <Card title="Your class">
        {state.classes.map((c) => <Choice key={c.id} type="radio" name="cls" checked={f.classChoice === c.id} onChange={() => form.setF({ ...f, classChoice: c.id })} title={c.name} desc={`Help teach this existing class · ${c.topic}`} />)}
        <Choice type="radio" name="cls" checked={f.classChoice === 'new'} onChange={() => form.setF({ ...f, classChoice: 'new' })} title="Add a new class" desc="Propose something new" />
        {f.classChoice === 'new' && <Field label="Class name" value={f.className} onChange={set('className')} error={shown.className} />}
        <Field as="textarea" label="Class description" value={f.description} onChange={set('description')} error={shown.description} maxLength={600} />
        <Field as="textarea" label="Qualifications & experience" value={f.qualifications} onChange={set('qualifications')} error={shown.qualifications} maxLength={600} />
      </Card>
    </Shell>
  );
}

export function VolunteerDriver() {
  const form = useVolunteerForm({ licence: '', licenceType: 'Class D (standard)', expiry: '', years: '', vehicle: '', seats: 4, accessible: false, insurance: false });
  const { f, set } = form;
  const [show, setShow] = useState(false);
  const errors = {
    ...form.baseErrors(),
    licence: !/^[A-Z0-9-]{6,}$/i.test(f.licence.trim()) ? 'Enter your licence number (at least 6 letters or digits).' : null,
    expiry: !f.expiry ? 'Enter the expiry date.' : f.expiry <= todayISO() ? 'Your licence must not be expired.' : null,
    years: !(Number(f.years) >= 2) ? 'Drivers need at least 2 years of driving experience.' : null,
    vehicle: !required(f.vehicle) ? 'Enter your vehicle make and model.' : null,
    insurance: !f.insurance ? 'Proof of insurance is required.' : null,
  };
  const onSubmit = useSubmit('driver', f, errors, setShow, () => [
    ['Licence', `${f.licenceType} · expires ${fmtDate(f.expiry)}`], ['Experience', `${f.years} years`],
    ['Vehicle', `${f.vehicle} · ${f.seats} seats${f.accessible ? ' · wheelchair accessible' : ''}`], ['Insurance', 'Confirmed'],
  ]);
  const shown = show ? errors : {};
  return (
    <Shell role="driver" title="Help a neighbor get there" intro="Drive on-demand rides or the neighborhood shuttle." errors={shown} onSubmit={onSubmit} {...form}
      consentText="I agree to a background check and a driving-record check before driving for BCS.">
      <Card title="Licence & experience">
        <div className="form-row">
          <Field label="Licence number" value={f.licence} onChange={set('licence')} error={shown.licence} />
          <Field as="select" label="Licence type" value={f.licenceType} onChange={set('licenceType')}>
            {['Class D (standard)', 'Class C (commercial)', 'CDL with passenger endorsement'].map((o) => <option key={o}>{o}</option>)}
          </Field>
        </div>
        <div className="form-row">
          <Field label="Expiry date" type="date" value={f.expiry} onChange={set('expiry')} error={shown.expiry} />
          <Field label="Years driving" type="number" min={0} value={f.years} onChange={set('years')} error={shown.years} />
        </div>
      </Card>
      <Card title="Vehicle">
        <div className="form-row">
          <Field label="Make and model" value={f.vehicle} onChange={set('vehicle')} error={shown.vehicle} placeholder="e.g. Honda Odyssey" />
          <Field label="Passenger seats" type="number" min={1} max={12} value={f.seats} onChange={set('seats')} />
        </div>
        <Check checked={f.accessible} onChange={(accessible) => form.setF({ ...f, accessible })}>My vehicle is wheelchair accessible.</Check>
        <Check checked={f.insurance} onChange={(insurance) => form.setF({ ...f, insurance })} error={shown.insurance}>I have current auto insurance and can upload proof when asked.</Check>
      </Card>
    </Shell>
  );
}

export function VolunteerCaregiver() {
  const form = useVolunteerForm({ experience: '', cpr: '', languages: '', tasks: [], limits: '' });
  const { f, set } = form;
  const [show, setShow] = useState(false);
  const errors = {
    ...form.baseErrors(),
    experience: !required(f.experience) ? 'Tell us about your caregiving experience.' : null,
    cpr: !f.cpr ? 'Choose an option.' : null,
    tasks: f.tasks.length === 0 ? 'Choose at least one task.' : null,
  };
  const onSubmit = useSubmit('care', f, errors, setShow, () => [
    ['Experience', f.experience], ['First aid & CPR', f.cpr], ['Languages', f.languages || 'English'],
    ['Tasks', f.tasks.map((t) => CARE_SERVICES.find((s) => s.id === t).name).join(', ')], ...(f.limits ? [['Limits', f.limits]] : []),
  ]);
  const shown = show ? errors : {};
  return (
    <Shell role="care" title="Offer a little care and company" intro="Visit neighbors at home. Training is provided." errors={shown} onSubmit={onSubmit} {...form}
      consentText="I agree to a background check and reference checks before visiting clients.">
      <Card title="Experience">
        <Field as="textarea" label="Caregiving experience" value={f.experience} onChange={set('experience')} error={shown.experience} maxLength={600} />
        <Field as="select" label="First aid & CPR" value={f.cpr} onChange={set('cpr')} error={shown.cpr}>
          <option value="">Choose…</option>
          {['Certified', 'Certification expired', 'Not certified — willing to train'].map((o) => <option key={o}>{o}</option>)}
        </Field>
        <Field label="Languages you speak" value={f.languages} onChange={set('languages')} placeholder="e.g. English, Spanish" />
      </Card>
      <Card title="Tasks you can help with">
        {CARE_SERVICES.map((s) => <Choice key={s.id} checked={f.tasks.includes(s.id)} onChange={() => form.toggleIn('tasks', s.id)} title={s.name} desc={s.desc} />)}
        {shown.tasks && <span className="field__error">{shown.tasks}</span>}
        <Field label="Anything you can’t do? (optional)" value={f.limits} onChange={set('limits')} placeholder="e.g. no lifting, no pets" />
      </Card>
    </Shell>
  );
}

export function VolunteerSubmitted() {
  const { ref } = useParams();
  const { state, user } = useStore();
  const app = state.volunteerApps.find((a) => a.ref === ref);
  if (!app) return <Page title="Application not found"><Button to="/volunteer">Back to volunteering</Button></Page>;
  return (
    <Page crumbs={[['Volunteer', '/volunteer'], ['Submitted']]} title="Application received" intro={`Reference ${app.ref}`}>
      <ConfirmNotice pending title="Your volunteer request has been received">
        Your {ROLE_NAMES[app.role].toLowerCase()} application is pending review. We’ll email {app.email} within 3–5 days. <Mock what="No email is sent; staff approve by hand in Staff tools" />
      </ConfirmNotice>
      <Columns aside={<Note>Once approved, your assignments will appear in My account.</Note>}>
        <Card title={ROLE_NAMES[app.role]}>
          <span><StatusPill status={app.status} /></span>
          <DetailRow label="Reference" value={app.ref} />
          <DetailRow label="Name" value={app.name} />
          {app.details.map(([l, v]) => <DetailRow key={l} label={l} value={v} />)}
        </Card>
        <PageActions>
          <Button to="/">Return to services</Button>
          {user && <Button primary to="/account">Go to My account</Button>}
        </PageActions>
      </Columns>
    </Page>
  );
}
