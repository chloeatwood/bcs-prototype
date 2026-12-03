// Shared building blocks. Each one matches a repeated block in the Figma file
// (Section card, Detail row, Status pill, Form field, Choice, Helpful note, Action, ...).
import { Component, useEffect, useId, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { money } from '../lib/util.js';

export function Page({ crumbs = [], progress, title, intro, children }) {
  useEffect(() => {
    if (title) document.title = `${title} · Best Community Service`;
  }, [title]);
  return (
    <main className="page" id="main" tabIndex={-1}>
      {(crumbs.length > 0 || progress) && (
        <div className="service-nav">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            {crumbs.map(([label, to]) => (
              <span key={label}>
                {' / '}
                {to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}
              </span>
            ))}
          </nav>
          {progress && (
            <div className="progress" aria-label="Progress">
              {progress.steps.map((s, i) => (
                <span key={s}>
                  {i > 0 && ' / '}
                  <span className={i === progress.current ? 'current' : ''} aria-current={i === progress.current ? 'step' : undefined}>
                    {i + 1} {s}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {title && (
        <div className="page-intro">
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
      )}
      {children}
    </main>
  );
}

export const Columns = ({ left, children, aside }) => (
  <div className={`columns ${left ? 'columns--left' : ''}`}>
    {left ? (
      <>
        <aside className="stack">{aside}</aside>
        <div className="stack">{children}</div>
      </>
    ) : (
      <>
        <div className="stack">{children}</div>
        <aside className="stack">{aside}</aside>
      </>
    )}
  </div>
);

export const Card = ({ title, summary, children, actions, className = '' }) => (
  <section className={`card ${summary ? 'card--summary' : ''} ${className}`}>
    {title && (actions ? <div className="spread"><h3>{title}</h3>{actions}</div> : <h3>{title}</h3>)}
    {children}
  </section>
);

export const DetailRow = ({ label, value, total }) => (
  <div className={`detail-row ${total ? 'detail-row--total' : ''}`}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

export const Divider = () => <hr className="divider" />;

export const Pill = ({ children, kind }) => <span className={`pill ${kind ? `pill--${kind}` : ''}`}>{children}</span>;

/** Free/Fee label so fee-based services are always marked (Need 1). */
export const FeePill = ({ amount, suffix = '' }) =>
  amount === 0 ? <Pill kind="free">Free</Pill> : <Pill>{`${money(amount)}${suffix}`}</Pill>;

export const STATUS_KIND = {
  Confirmed: undefined, Completed: 'free', Canceled: 'error', Waitlisted: 'warn', Requested: 'warn', 'Pending review': 'warn',
  Approved: 'free', Rejected: 'error', Paid: 'free', Refunded: 'muted', Scheduled: undefined, Denied: 'error',
};
export const StatusPill = ({ status }) => <Pill kind={STATUS_KIND[status]}>{status}</Pill>;

export const Note = ({ children }) => <div className="note">{children}</div>;

export const Alert = ({ kind = 'error', children }) => (
  <div className={`alert alert--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
    {children}
  </div>
);

export function Button({ to, primary, block, small, danger, selected, children, ...rest }) {
  const cls = `btn ${primary ? 'btn--primary' : ''} ${block ? 'btn--block' : ''} ${small ? 'btn--sm' : ''} ${danger ? 'btn--danger' : ''} ${selected ? 'btn--selected' : ''}`;
  if (to) return <Link className={cls} to={to} {...rest}>{children}</Link>;
  return <button type="button" className={cls} {...rest}>{children}</button>;
}

export const PageActions = ({ children }) => <div className="page-actions">{children}</div>;

export function Field({ label, error, hint, as = 'input', children, className = '', ...props }) {
  const id = useId();
  const Tag = as;
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      {as === 'select' ? (
        <select id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...props}>{children}</select>
      ) : (
        <Tag id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...props} />
      )}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error" id={`${id}-e`}>{error}</span>}
    </div>
  );
}

export function Choice({ type = 'checkbox', name, checked, onChange, title, desc, value, disabled }) {
  return (
    <label className={`choice ${checked ? 'choice--selected' : ''} ${disabled ? 'choice--disabled' : ''}`}>
      <input type={type} name={name} checked={!!checked} onChange={onChange} disabled={disabled} />
      <span className="choice__body">
        <span className="choice__title">{title}</span>
        {desc && <span className="choice__desc">{desc}</span>}
      </span>
      {value !== undefined && <span className="choice__value">{value}</span>}
    </label>
  );
}

export function Check({ checked, onChange, children, error }) {
  return (
    <div className="stack stack--tight" style={{ gap: 4 }}>
      <label className="check">
        <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={!!error} />
        <span>{children}</span>
      </label>
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}

export const ConfirmNotice = ({ title, children, pending }) => (
  <div className={`confirm-notice ${pending ? 'confirm-notice--pending' : ''}`} role="status">
    <div className="confirm-notice__icon" aria-hidden="true">{pending ? '…' : '✓'}</div>
    <div className="stack stack--tight" style={{ gap: 8 }}>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  </div>
);

export function Modal({ title, onClose, children, footer }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // Runs once per opening. (Depending on onClose would re-run on every render and steal focus.)
  useEffect(() => {
    const onClose = () => closeRef.current();
    const prev = document.activeElement;
    ref.current?.focus();
    // Focus trap (K4): Tab and Shift+Tab cycle inside the dialog; Escape closes it.
    const onKey = (e) => {
      if (e.key === 'Escape') return onClose();
      if (e.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex="0"]')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, []);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="spread">
          <h3 style={{ fontSize: 21 }}>{title}</h3>
          <button className="modal__close" onClick={onClose} aria-label="Close">×</button>
        </div>
        {children}
        {footer && <div className="page-actions">{footer}</div>}
      </div>
    </div>
  );
}

export const Stepper = ({ value, onChange, min = 0, max = 999, label }) => (
  <div className="stepper" role="group" aria-label={label}>
    <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer ${label}`}>−</button>
    <span aria-live="polite">{value}</span>
    <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More ${label}`}>+</button>
  </div>
);

export const Empty = ({ children, action }) => (
  <div className="empty stack stack--tight" style={{ alignItems: 'center' }}>
    <p>{children}</p>
    {action}
  </div>
);

export const Tabs = ({ tabs }) => (
  <nav className="tabs" aria-label="Sections">
    {tabs.map(([label, to]) => (
      <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'active' : '')}>
        {label}
      </NavLink>
    ))}
  </nav>
);

const ICONS = {
  door: <><path d="M13 4h3a2 2 0 0 1 2 2v14" /><path d="M2 20h3" /><path d="M13 20h9" /><path d="M10 12v.01" /><path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" /></>,
  book: <><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" /></>,
  bus: <><path d="M8 6v6" /><path d="M15 6v6" /><path d="M2 12h19.6" /><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" /><circle cx="7" cy="18" r="2" /><path d="M9 18h5" /><circle cx="16" cy="18" r="2" /></>,
  house: <><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M12 17.5s-3-1.6-3-3.5a1.5 1.5 0 0 1 3-.5 1.5 1.5 0 0 1 3 .5c0 1.9-3 3.5-3 3.5z" /></>,
  heart: <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />,
  package: <><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" /><path d="M12 22V12" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="m7.5 4.27 9 5.15" /></>,
  hand: <><path d="M11 12h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 14" /><path d="m7 18 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" /><path d="m2 13 6 6" /></>,
  arrow: <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
};
export const Icon = ({ name, size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONS[name]}
  </svg>
);

/** P16: one consistent badge on every mocked feature, with the reason as a tooltip and for screen readers. */
export const Mock = ({ what }) => (
  <span className="pill pill--mock" title={what} aria-label={`Mock: ${what}`} data-mock>
    Mock
  </span>
);

/** P15: catches a crash in any page and shows a recovery message instead of a blank screen. */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="page" id="main" tabIndex={-1}>
        <div className="page-intro">
          <h2>Something went wrong</h2>
          <p>This page hit an unexpected problem. Your other bookings are safe.</p>
        </div>
        <div className="row">
          <a className="btn btn--primary" href="#/">Return to services</a>
          <button type="button" className="btn" onClick={() => this.setState({ error: null })}>Try again</button>
        </div>
      </main>
    );
  }
}
