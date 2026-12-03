import { Link, useSearchParams } from 'react-router-dom';
import { CARE_SERVICES, CATERING, EQUIPMENT, PACKAGES, ROOMS, SERVICES } from '../data/seed.js';
import { useStore } from '../store.jsx';
import { money, fmtDate } from '../lib/util.js';
import { Card, DetailRow, Empty, FeePill, Icon, Page, Pill } from '../ui/ui.jsx';

export function Home() {
  return (
    <Page title="Choose a service">
      <div className="service-grid">
        {SERVICES.map((s) => (
          <Link key={s.id} to={s.to} className="service-card">
            <span className="service-card__icon"><Icon name={s.icon} /></span>
            <span className="service-card__body">
              <span className="service-card__title">{s.title}</span>
              <span className="service-card__desc">{s.desc}</span>
              <span><Pill kind={s.fee === 'Free' ? 'free' : s.fee === 'Optional' ? 'muted' : undefined}>{s.fee}</Pill></span>
            </span>
            <Icon name="arrow" size={18} />
          </Link>
        ))}
      </div>
    </Page>
  );
}

/** Site search (WBS 6.2.2): searches services, rooms, classes, care, packages and add-ons in the demo data. */
export function Search() {
  const [params] = useSearchParams();
  const { state } = useStore();
  const q = (params.get('q') || '').trim().toLowerCase();
  const fees = state.fees;

  const index = [
    ...SERVICES.map((s) => ({ kind: 'Service', title: s.title, desc: s.desc, to: s.to })),
    ...ROOMS.map((r) => ({ kind: 'Room', title: r.name, desc: `${r.desc} Good for: ${r.suggested.join(', ')}.`, to: `/rooms/${r.id}`, price: `${money(fees.room[r.id])}/h` })),
    ...state.classes.map((c) => ({ kind: 'Class', title: c.name, desc: `${c.topic} · ${c.desc} ${fmtDate(c.date)}`, to: `/classes/${c.id}`, price: money(fees.class[c.id]) })),
    ...CARE_SERVICES.map((c) => ({ kind: 'Home care', title: c.name, desc: c.desc, to: '/care', price: `${money(fees.caregiverRate)}/h` })),
    ...PACKAGES.map((p) => ({ kind: 'Package', title: p.name, desc: `${p.tag}. ${p.desc}`, to: `/packages/${p.id}` })),
    ...CATERING.map((c) => ({ kind: 'Room add-on', title: c.name, desc: `Catering add-on for room bookings. ${c.desc}`, to: '/rooms', price: `${money(fees.catering[c.id])} ${c.unit}` })),
    ...EQUIPMENT.map((e) => ({ kind: 'Room add-on', title: e.name, desc: `Equipment add-on for room bookings. ${e.desc}`, to: '/rooms', price: money(fees.equipment[e.id]) })),
    { kind: 'Transportation', title: 'On-demand ride', desc: 'Door-to-door ride now or scheduled ahead.', to: '/transport/ride', price: `${money(fees.rideFare)} per rider` },
    { kind: 'Transportation', title: 'Neighborhood shuttle', desc: 'Free hourly loop shuttle timetable.', to: '/transport/shuttle', price: 'Free' },
    { kind: 'Volunteer', title: 'Volunteer to teach, drive or care', desc: 'Share your time with neighbors.', to: '/volunteer' },
    { kind: 'Donations', title: 'Donate', desc: 'One-time or monthly gifts, anonymous or with an account.', to: '/donate' },
  ];
  const words = q.split(/\s+/).filter(Boolean);
  const results = words.length ? index.filter((r) => words.every((w) => `${r.kind} ${r.title} ${r.desc}`.toLowerCase().includes(w))) : [];

  return (
    <Page crumbs={[['Search']]} title={q ? `Results for “${params.get('q')}”` : 'Search'} intro={q ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Type in the search box above to find services, classes and more.'}>
      <div className="stack" style={{ maxWidth: 824 }}>
        {q && results.length === 0 && (
          <Empty action={<Link className="btn" to="/">Browse all services</Link>}>
            Nothing matched “{params.get('q')}”. Try a shorter word such as “ride”, “class” or “room”.
          </Empty>
        )}
        {results.map((r) => (
          <Link key={`${r.kind}-${r.title}`} to={r.to} style={{ textDecoration: 'none' }}>
            <Card>
              <div className="spread">
                <div className="stack stack--tight" style={{ gap: 6 }}>
                  <span className="muted">{r.kind}</span>
                  <h4>{r.title}</h4>
                  <span className="small">{r.desc}</span>
                </div>
                {r.price && <Pill kind={r.price === 'Free' ? 'free' : undefined}>{r.price}</Pill>}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </Page>
  );
}

/** Public fee schedule (WBS 4.2.1). Reads the same fee table every screen uses. */
export function Fees() {
  const { state } = useStore();
  const f = state.fees;
  const section = (title, rows) => (
    <Card title={title}>
      {rows.map(([label, amount, suffix]) => (
        <div className="spread" key={label}>
          <span>{label}</span>
          <FeePill amount={amount} suffix={suffix} />
        </div>
      ))}
    </Card>
  );
  return (
    <Page crumbs={[['Fees']]} title="Fee schedule" intro="Free services are marked Free. Fee-based services are paid online at checkout. All amounts in USD.">
      <div className="grid-2">
        <div className="stack">
          {section('Rooms (per hour)', ROOMS.map((r) => [r.name, f.room[r.id], '/h']))}
          {section('Classes', state.classes.map((c) => [c.name, f.class[c.id]]))}
          {section('Transportation', [['Neighborhood shuttle', 0], ['On-demand ride', f.rideFare, ' per rider']])}
        </div>
        <div className="stack">
          {section('Home care', [['Caregiver visit', f.caregiverRate, '/h']])}
          {section('Room add-ons: catering', CATERING.map((c) => [`${c.name} (${c.unit})`, f.catering[c.id]]))}
          {section('Room add-ons: cleaning & equipment', [
            ['Standard cleaning', f.cleaning.standard], ['Self-clean', 0],
            ...EQUIPMENT.map((e) => [e.name, f.equipment[e.id]]),
          ])}
          <Card summary>
            <DetailRow label="Cancellations" value="Refund on request" />
            <p className="small">Cancel a paid booking from My account and a refund request goes to our staff.</p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

export function NotFound() {
  return (
    <Page title="Page not found" intro="We couldn’t find that page.">
      <Link className="btn btn--primary" to="/">Return to services</Link>
    </Page>
  );
}
