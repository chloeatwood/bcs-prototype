// One shared calendar (WBS 6.3.2). Replaces the 8 separate calendar code layers in Figma.
// Keyboard (K5): the grid is a single Tab stop. Arrow keys move by day/week, Home/End go to the
// start/end of the week, Page Up/Down change month, Enter or Space picks the focused day.
// Unavailable days stay focusable (so arrow keys can pass over them) but can't be picked, and
// their reason is read out by screen readers.
import { useEffect, useRef, useState } from 'react';
import { addDays, fromISO, toISO, todayISO } from '../lib/util.js';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const shift = (iso, days) => addDays(days, fromISO(iso));
const shiftMonth = (iso, n) => {
  const d = fromISO(iso);
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return toISO(new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last)));
};

export default function Calendar({ value, onChange, isDisabled = () => false, minOffset = 0, maxDays = 120, label = 'Choose a date' }) {
  const min = addDays(minOffset);
  const max = addDays(maxDays);
  const today = todayISO();
  const clamp = (iso) => (iso < min ? min : iso > max ? max : iso);
  const [active, setActive] = useState(clamp(value || min)); // the day that holds the Tab stop
  const [hasFocus, setHasFocus] = useState(false);
  const grid = useRef(null);

  const view = fromISO(active);
  const y = view.getFullYear();
  const m = view.getMonth();
  const first = new Date(y, m, 1);
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(toISO(new Date(y, m, d)));

  useEffect(() => {
    if (value) setActive(clamp(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Keep DOM focus on the active day while the user moves with the keyboard.
  useEffect(() => {
    if (hasFocus) grid.current?.querySelector(`[data-iso="${active}"]`)?.focus();
  }, [active, hasFocus]);

  const reasonFor = (iso) => (iso < min ? 'Past date' : iso > max ? 'Not open for booking yet' : isDisabled(iso));
  const canPrev = toISO(new Date(y, m, 0)) >= min;
  const canNext = toISO(new Date(y, m + 1, 1)) <= max;

  const onKeyDown = (e) => {
    const moves = {
      ArrowLeft: () => shift(active, -1), ArrowRight: () => shift(active, 1),
      ArrowUp: () => shift(active, -7), ArrowDown: () => shift(active, 7),
      Home: () => shift(active, -fromISO(active).getDay()), End: () => shift(active, 6 - fromISO(active).getDay()),
      PageUp: () => shiftMonth(active, -1), PageDown: () => shiftMonth(active, 1),
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    setActive(clamp(moves[e.key]()));
  };

  const pick = (iso) => {
    setActive(iso);
    if (!reasonFor(iso)) onChange(iso);
  };

  return (
    <div className="cal" role="group" aria-label={label}>
      <div className="cal__head">
        <button type="button" className="cal__nav" onClick={() => setActive(clamp(shiftMonth(active, -1)))} disabled={!canPrev} aria-label="Previous month">‹</button>
        <span aria-live="polite">{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
        <button type="button" className="cal__nav" onClick={() => setActive(clamp(shiftMonth(active, 1)))} disabled={!canNext} aria-label="Next month">›</button>
      </div>
      <div className="cal__grid" ref={grid} onKeyDown={onKeyDown} onFocus={() => setHasFocus(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHasFocus(false)}>
        {DOW.map((d) => <div key={d} className="cal__dow" aria-hidden="true">{d}</div>)}
        {cells.map((iso, i) => {
          if (!iso) return <div key={`e${i}`} />;
          const reason = reasonFor(iso);
          const selected = iso === value;
          return (
            <button
              key={iso}
              type="button"
              data-iso={iso}
              tabIndex={iso === active ? 0 : -1}
              className={`cal__day ${selected ? 'cal__day--selected' : ''} ${!reason ? 'cal__day--avail' : ''}`}
              aria-disabled={reason ? 'true' : undefined}
              aria-pressed={selected}
              aria-label={`${fromISO(iso).toDateString()}${reason ? ` — ${reason === true ? 'unavailable' : reason}` : ''}${iso === today ? ' (today)' : ''}`}
              title={typeof reason === 'string' ? reason : undefined}
              onClick={() => pick(iso)}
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
      <p className="sr-only">Use arrow keys to move between days and Enter to choose.</p>
    </div>
  );
}
