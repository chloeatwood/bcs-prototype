// Mock sign-in, registration and password reset (WBS 6.1.1). Demo accounts only; no real auth.
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DEMO_PASSWORD } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { isEmail, isPhone, required, focusFirstError } from '../lib/util.js';
import { Alert, Button, Card, Check, Columns, Field, Note, Page, PageActions, Mock } from '../ui/ui.jsx';

const HOME_FOR_ROLE = { staff: '/staff', admin: '/admin' };

export function SignIn() {
  const [params] = useSearchParams();
  const next = params.get('next');
  const donor = params.get('context') === 'donor';
  const { login, state } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', keep: false });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!isEmail(form.email)) errs.email = 'Enter a valid email address.';
    if (!required(form.password)) errs.password = 'Enter your password.';
    setErrors(errs);
    setFailure('');
    if (Object.keys(errs).length) return focusFirstError();
    const res = login(form.email, form.password);
    if (!res.ok) return setFailure(res.message);
    navigate(next || HOME_FOR_ROLE[res.user.role] || '/account');
  };

  return (
    <Page
      crumbs={donor ? [['Donations', '/donate'], ['Sign in']] : [['Sign in']]}
      title="Welcome back"
      intro={donor ? 'Sign in to give with your donor account and keep every receipt in one place.' : 'Sign in to see your bookings, invoices, donations or volunteer assignments.'}
    >
      <Columns
        aside={
          <>
            <Card summary title="Demo accounts">
              <p className="small">Every demo account uses the password <strong>{DEMO_PASSWORD}</strong>.</p>
              {state.users.filter((u) => u.id.startsWith('u-') && !u.disabled).slice(0, 5).map((u) => (
                <div className="spread small" key={u.id}>
                  <span>{u.role}</span>
                  <button className="link-btn" type="button" onClick={() => setForm({ ...form, email: u.email, password: DEMO_PASSWORD })}>{u.email}</button>
                </div>
              ))}
            </Card>
            {donor && (
              <Card title="Other ways to give">
                <Button to="/donate/amount?mode=anon" block>Donate anonymously</Button>
                <Button to="/register?role=donor&next=/donate/amount" block>Create a donor account</Button>
              </Card>
            )}
          </>
        }
      >
        <form onSubmit={submit} noValidate className="stack">
          <Card title="Sign in" actions={<Mock what="Demo accounts only — no real authentication" />}>
            {failure && <Alert>{failure}</Alert>}
            <Field label="Email" type="email" autoComplete="email" value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Field label="Password" type="password" autoComplete="current-password" value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <div className="spread">
              <Check checked={form.keep} onChange={(keep) => setForm({ ...form, keep })}>Keep me signed in</Check>
              <Link to="/forgot" className="small">Forgot password?</Link>
            </div>
          </Card>
          <PageActions>
            <Button to={donor ? '/donate' : '/'}>{donor ? 'Back to giving options' : 'Back to services'}</Button>
            <button className="btn btn--primary" type="submit">{donor ? 'Sign in & continue to donation' : 'Sign in'}</button>
          </PageActions>
          <p className="small">New here? <Link to={`/register${params.toString() ? `?${params}` : ''}`}>Create an account</Link></p>
        </form>
      </Columns>
    </Page>
  );
}

export function Register() {
  const [params] = useSearchParams();
  const next = params.get('next');
  const { register } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first: '', last: '', email: '', phone: '', password: '', confirm: '', role: params.get('role') === 'donor' ? 'donor' : 'client', updates: false, terms: false,
  });
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const donor = form.role === 'donor';

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!required(form.first)) errs.first = 'Enter your first name.';
    if (!required(form.last)) errs.last = 'Enter your last name.';
    if (!isEmail(form.email)) errs.email = 'Enter a valid email address.';
    if (form.phone && !isPhone(form.phone)) errs.phone = 'Enter a 10-digit phone number.';
    if (form.password.length < 12) errs.password = 'Use at least 12 characters.';
    if (form.confirm !== form.password) errs.confirm = 'Passwords don’t match.';
    if (!form.terms) errs.terms = 'You need to accept the terms to create an account.';
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirstError();
    const res = register({ name: `${form.first.trim()} ${form.last.trim()}`, email: form.email, phone: form.phone, password: form.password, role: form.role });
    if (!res.ok) return setFailure(res.message);
    navigate(next || '/account');
  };

  return (
    <Page crumbs={donor ? [['Donations', '/donate'], ['Create account']] : [['Create account']]} title={donor ? 'Create your donor account' : 'Create your account'} intro="One account for bookings, donations and reminders.">
      <Columns aside={<Note>This is a demo. Your details are kept only in this browser and no email is sent.</Note>}>
        <form onSubmit={submit} noValidate className="stack">
          <Card title="Your details" actions={<Mock what="The account is stored only in this browser" />}>
            {failure && <Alert>{failure}</Alert>}
            <div className="field">
              <span className="label">I mainly want to</span>
              <div className="row">
                <Button selected={!donor} onClick={() => setForm({ ...form, role: 'client' })} aria-pressed={!donor}>Use services</Button>
                <Button selected={donor} onClick={() => setForm({ ...form, role: 'donor' })} aria-pressed={donor}>Donate</Button>
              </div>
            </div>
            <div className="form-row">
              <Field label="First name" value={form.first} onChange={set('first')} error={errors.first} autoComplete="given-name" />
              <Field label="Last name" value={form.last} onChange={set('last')} error={errors.last} autoComplete="family-name" />
            </div>
            <div className="form-row">
              <Field label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} autoComplete="email" />
              <Field label="Phone (optional)" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
            </div>
            <div className="form-row">
              <Field label="Password" type="password" value={form.password} onChange={set('password')} error={errors.password} hint="Use at least 12 characters." autoComplete="new-password" />
              <Field label="Confirm password" type="password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" />
            </div>
            <Check checked={form.updates} onChange={(updates) => setForm({ ...form, updates })}>Send me occasional updates about BCS programs.</Check>
            <Check checked={form.terms} onChange={(terms) => setForm({ ...form, terms })} error={errors.terms}>I agree to the BCS terms and privacy policy.</Check>
          </Card>
          <PageActions>
            <Button to={donor ? '/donate' : '/signin'}>{donor ? 'Back to giving options' : 'Back to sign in'}</Button>
            <button className="btn btn--primary" type="submit">{donor ? 'Create account & choose amount' : 'Create account'}</button>
          </PageActions>
          {donor && <p className="small"><Link to="/donate/amount?mode=anon">Donate anonymously instead</Link></p>}
        </form>
      </Columns>
    </Page>
  );
}

export function Forgot() {
  const { requestPasswordReset } = useStore();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (!isEmail(email)) {
      setError('Enter a valid email address.');
      return focusFirstError();
    }
    setError('');
    requestPasswordReset(email);
    setSent(true);
  };
  return (
    <Page crumbs={[['Sign in', '/signin'], ['Reset password']]} title="Reset your password">
      <form onSubmit={submit} noValidate className="stack" style={{ maxWidth: 824 }}>
        <Card title="Get a reset link" actions={<Mock what="No email is sent" />}>
          {sent ? (
            <Alert kind="ok">If an account exists for {email}, a reset link is on its way. (Demo: nothing was actually sent.)</Alert>
          ) : (
            <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          )}
        </Card>
        <PageActions>
          <Button to="/signin">Back to sign in</Button>
          {!sent && <button className="btn btn--primary" type="submit">Send reset link</button>}
        </PageActions>
      </form>
    </Page>
  );
}
