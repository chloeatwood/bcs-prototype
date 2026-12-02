// One shared calendar (WBS 6.3.2). Replaces the 8 separate calendar code layers in Figma.
import { useState } from 'react';
import { addDays, fromISO, toISO, todayISO } from '../lib/util.js';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Calendar({ value, onChange, isDisabled = () => false, minOffset = 0, maxDays = 120, label = 'Choose a date' }) {
  const start = value ? fromISO(value) : fromISO(addDays(minOffset));
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const min = addDays(minOffset);
  const max = addDays(maxDays);
  const today = todayISO();

  const first = new Date(view.y, view.m, 1);
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toISO(new Date(view.y, view.m, d)));

  const monthLabel = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const canPrev = toISO(new Date(view.y, view.m, 0)) >= min;
  const canNext = toISO(new Date(view.y, view.m + 1, 1)) <= max;
  const move = (delta) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <div className="cal" role="group" aria-label={label}>
      <div className="cal__head">
        <button type="button" className="cal__nav" onClick={() => move(-1)} disabled={!canPrev} aria-label="Previous month">‹</button>
        <span aria-live="polite">{monthLabel}</span>
        <button type="button" className="cal__nav" onClick={() => move(1)} disabled={!canNext} aria-label="Next month">›</button>
      </div>
      <div className="cal__grid">
        {DOW.map((d) => <div key={d} className="cal__dow">{d}</div>)}
        {cells.map((iso, i) => {
          if (!iso) return <div key={`e${i}`} />;
          const reason = iso < min ? 'Past date' : iso > max ? 'Not open for booking yet' : isDisabled(iso);
          const selected = iso === value;
          return (
            <button
              key={iso}
              type="button"
              className={`cal__day ${selected ? 'cal__day--selected' : ''} ${!reason ? 'cal__day--avail' : ''}`}
              disabled={!!reason}
              aria-pressed={selected}
              aria-label={`${fromISO(iso).toDateString()}${reason ? ` — ${reason === true ? 'unavailable' : reason}` : ''}${iso === today ? ' (today)' : ''}`}
              title={typeof reason === 'string' ? reason : undefined}
              onClick={() => onChange(iso)}
            >
              {fromISO(iso).getDate()}
            </button>
          );
        })}
      </div>
      <div className="cal__legend" aria-hidden="true">
        <span><i style={{ background: '#eef9ff', border: '1px solid #8f95d3' }} />Available</span>
        <span><i style={{ background: '#58504a' }} />Selected</span>
        <span><i style={{ background: '#e6e1dc' }} />Unavailable</span>
      </div>
    </div>
  );
}
