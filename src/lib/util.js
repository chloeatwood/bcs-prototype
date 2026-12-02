// Small helpers shared across pages: dates, money, references, validation and mock services.

export const money = (n) => (n === 0 ? 'Free' : `$${Number(n).toFixed(2)}`);
export const usd = (n) => `$${Number(n).toFixed(2)}`;

const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayISO = () => toISO(new Date());
export const addDays = (n, base = new Date()) => {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const daysFromToday = (iso) => Math.round((fromISO(iso) - fromISO(todayISO())) / 86400000);
export const fmtDate = (iso) =>
  iso ? fromISO(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '—';
export const fmtShort = (iso) => (iso ? fromISO(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—');
export const weekday = (iso) => fromISO(iso).getDay(); // 0 = Sunday

// Times are stored as minutes after midnight.
export const fmtTime = (mins) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${pad(m)} ${ampm}`;
};
export const fmtRange = (start, hours) => `${fmtTime(start)}–${fmtTime(start + hours * 60)}`;
export const nowMinutes = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
export const overlaps = (aStart, aHours, bStart, bHours) => aStart < bStart + bHours * 60 && bStart < aStart + aHours * 60;

// Reference numbers follow the Figma pattern, e.g. BCS-R261112-014.
const REF_LETTER = { room: 'R', class: 'C', ride: 'T', shuttle: 'T', care: 'H', package: 'P', donation: 'D', volunteer: 'V', waitlist: 'W' };
export const makeRef = (type, seq) => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  return `BCS-${REF_LETTER[type] || 'X'}${ymd}-${String(seq).padStart(3, '0')}`;
};

// Validation
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const isPhone = (s) => s.replace(/\D/g, '').length >= 10;
export const required = (v) => (typeof v === 'string' ? v.trim().length > 0 : v !== null && v !== undefined && v !== false);

// ---- Mock services (no network calls are ever made) ----

// Card numbers: any 16 digits pass the format check. 4000 0000 0000 0002 always declines.
export const DECLINE_CARD = '4000000000000002';
export const TEST_CARD = '4242 4242 4242 4242';

export function validateCard({ name, number, expiry, cvc }) {
  const errors = {};
  const digits = number.replace(/\s/g, '');
  if (!required(name)) errors.cardName = 'Enter the name on the card.';
  if (!/^\d{16}$/.test(digits)) errors.cardNumber = 'Enter a 16-digit card number.';
  const m = expiry.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!m) errors.cardExpiry = 'Use MM / YY.';
  else {
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const now = new Date();
    if (month < 1 || month > 12) errors.cardExpiry = 'Month must be 01–12.';
    else if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1))
      errors.cardExpiry = 'This card has expired.';
  }
  if (!/^\d{3,4}$/.test(cvc)) errors.cardCvc = 'Enter the 3-digit security code.';
  return errors;
}

/** Pretend to charge a card. Resolves after a short delay so the loading state is visible. */
export function mockCharge(card, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const digits = card.number.replace(/\s/g, '');
      if (digits === DECLINE_CARD) resolve({ ok: false, message: 'Payment declined. Your card was not charged. Try a different card.' });
      else resolve({ ok: true, last4: digits.slice(-4), amount });
    }, 900);
  });
}

export const formatCardNumber = (v) =>
  v
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
export const formatExpiry = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
};

/**
 * Keyboard/screen-reader support (K7): after a failed submit, move focus to the first
 * invalid field so its error message is read out. Falls back to the first error message.
 */
export function focusFirstError() {
  requestAnimationFrame(() => {
    const field = document.querySelector('main [aria-invalid="true"]');
    if (field) {
      field.focus();
      return;
    }
    const msg = document.querySelector('main .field__error, main .alert--error');
    if (msg) {
      msg.setAttribute('tabindex', '-1');
      msg.focus();
    }
  });
}
