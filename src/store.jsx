// In-browser demo "backend". All data is fake and lives in memory (mirrored to localStorage
// so a page refresh keeps the demo state). Nothing is ever sent over the network.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_FEES, makeAssignments, makeBookings, makeClasses, makeDonations, makeShuttleLoad, makeUsers, makeVolunteerApps,
} from './data/seed.js';
import { makeRef, todayISO } from './lib/util.js';

const STORAGE_KEY = 'bcs-demo-v1';

function freshState() {
  return {
    seq: 30,
    sessionUserId: null,
    users: makeUsers(),
    fees: structuredClone(DEFAULT_FEES),
    classes: makeClasses(),
    bookings: makeBookings(),
    donations: makeDonations(),
    volunteerApps: makeVolunteerApps(),
    assignments: makeAssignments(),
    shuttleLoad: makeShuttleLoad(),
    draft: null,
    outbox: [], // mock emails / texts that "would" be sent
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...freshState(), ...JSON.parse(raw) };
  } catch {
    /* storage unavailable: fall back to memory only */
  }
  return freshState();
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);

  const update = useCallback((fn) => {
    setState((s) => {
      const next = fn(s);
      stateRef.current = next;
      return next;
    });
  }, []);

  const nextRef = (type) => {
    const seq = stateRef.current.seq + 1;
    update((s) => ({ ...s, seq }));
    return makeRef(type, seq);
  };

  const queueMessage = (s, to, subject) => ({
    ...s,
    outbox: [...s.outbox, { to, subject, at: new Date().toISOString() }],
  });

  const actions = useMemo(
    () => ({
      // ---- Mock auth ----
      login(email, password) {
        const user = stateRef.current.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
        if (!user || user.password !== password) return { ok: false, message: 'That email and password don’t match a demo account.' };
        if (user.disabled) return { ok: false, message: 'This account has been deactivated by an administrator.' };
        update((s) => ({ ...s, sessionUserId: user.id }));
        return { ok: true, user };
      },
      logout() {
        update((s) => ({ ...s, sessionUserId: null }));
      },
      register({ name, email, phone, password, role }) {
        if (stateRef.current.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase()))
          return { ok: false, message: 'An account with this email already exists. Try signing in.' };
        const user = { id: `u-${Date.now()}`, name, email: email.trim(), phone, password, role };
        update((s) => queueMessage({ ...s, users: [...s.users, user], sessionUserId: user.id }, user.email, 'Welcome to Best Community Service'));
        return { ok: true, user };
      },
      requestPasswordReset(email) {
        update((s) => queueMessage(s, email, 'Reset your password'));
      },

      // ---- Draft (what is being checked out) ----
      setDraft(draft) {
        update((s) => ({ ...s, draft }));
      },
      clearDraft() {
        update((s) => ({ ...s, draft: null }));
      },

      // ---- Bookings ----
      createBooking({ draft, contact, payment, reminder }) {
        const ref = nextRef(draft.refType || draft.type);
        const booking = {
          ref,
          type: draft.type,
          userId: stateRef.current.sessionUserId,
          title: draft.title,
          date: draft.date,
          start: draft.start ?? null,
          status: draft.status || 'Confirmed',
          rows: draft.rows,
          items: draft.items,
          total: draft.total,
          payment: payment || null,
          contact,
          reminder: reminder || null,
          createdAt: todayISO(),
          meta: draft.meta || {},
          next: draft.next || [],
        };
        update((s) => {
          let n = { ...s, bookings: [booking, ...s.bookings], draft: null };
          const m = booking.meta;
          if (m.classId && booking.status !== 'Waitlisted')
            n.classes = n.classes.map((c) => (c.id === m.classId ? { ...c, enrolled: c.enrolled + (m.places || 1) } : c));
          if (m.classId && booking.status === 'Waitlisted')
            n.classes = n.classes.map((c) => (c.id === m.classId ? { ...c, waitlist: (c.waitlist || 0) + 1 } : c));
          (m.shuttle || []).forEach(({ date, time, seats }) => {
            const key = `${date}|${time}`;
            n.shuttleLoad = { ...n.shuttleLoad, [key]: (n.shuttleLoad[key] || 0) + seats };
          });
          n = queueMessage(n, contact?.email, `Confirmation ${ref}`);
          return n;
        });
        return ref;
      },
      cancelBooking(ref) {
        update((s) => {
          const b = s.bookings.find((x) => x.ref === ref);
          if (!b || b.status === 'Canceled') return s;
          let n = {
            ...s,
            bookings: s.bookings.map((x) =>
              x.ref === ref ? { ...x, status: 'Canceled', refund: x.total > 0 && x.payment ? 'Requested' : x.refund } : x,
            ),
          };
          const m = b.meta || {};
          // Release the class place and shuttle seats so others can book them.
          if (m.classId)
            n.classes = n.classes.map((c) =>
              c.id !== m.classId ? c : b.status === 'Waitlisted' ? { ...c, waitlist: Math.max(0, (c.waitlist || 0) - 1) } : { ...c, enrolled: Math.max(0, c.enrolled - (m.places || 1)) },
            );
          (m.shuttle || []).forEach(({ date, time, seats }) => {
            const key = `${date}|${time}`;
            n.shuttleLoad = { ...n.shuttleLoad, [key]: Math.max(0, (n.shuttleLoad[key] || 0) - seats) };
          });
          return queueMessage(n, b.contact?.email, `Canceled ${ref}`);
        });
      },
      requestRefund(ref) {
        update((s) => ({ ...s, bookings: s.bookings.map((b) => (b.ref === ref ? { ...b, refund: 'Requested' } : b)) }));
      },

      // ---- Donations ----
      donate(gift) {
        const ref = nextRef('donation');
        const record = { ref, userId: stateRef.current.sessionUserId, date: todayISO(), status: 'Paid', ...gift };
        update((s) => queueMessage({ ...s, donations: [record, ...s.donations] }, gift.receiptEmail, `Donation receipt ${ref}`));
        return ref;
      },
      cancelRecurring(ref) {
        update((s) => ({ ...s, donations: s.donations.map((d) => (d.ref === ref ? { ...d, frequency: 'monthly-canceled' } : d)) }));
      },

      // ---- Volunteers ----
      submitVolunteer(app) {
        const ref = nextRef('volunteer');
        const record = { ref, userId: stateRef.current.sessionUserId, status: 'Pending review', date: todayISO(), ...app };
        update((s) => queueMessage({ ...s, volunteerApps: [record, ...s.volunteerApps] }, app.email, `Volunteer application ${ref}`));
        return ref;
      },

      // ---- Staff tools ----
      setAppStatus(ref, status) {
        update((s) => {
          const app = s.volunteerApps.find((a) => a.ref === ref);
          let users = s.users;
          if (app?.userId && status === 'Approved')
            users = users.map((u) => (u.id === app.userId && u.role === 'client' ? { ...u, role: 'volunteer' } : u));
          return queueMessage(
            { ...s, users, volunteerApps: s.volunteerApps.map((a) => (a.ref === ref ? { ...a, status } : a)) },
            app?.email,
            `Your volunteer application: ${status}`,
          );
        });
      },
      addAssignment(a) {
        update((s) => ({ ...s, assignments: [{ id: `a${Date.now()}`, status: 'Scheduled', ...a }, ...s.assignments] }));
      },
      setAssignmentStatus(id, status) {
        update((s) => ({ ...s, assignments: s.assignments.map((a) => (a.id === id ? { ...a, status } : a)) }));
      },
      setBookingStatus(ref, status) {
        update((s) => ({ ...s, bookings: s.bookings.map((b) => (b.ref === ref ? { ...b, status } : b)) }));
      },
      setRefund(ref, refund) {
        update((s) => ({ ...s, bookings: s.bookings.map((b) => (b.ref === ref ? { ...b, refund } : b)) }));
      },
      setEquipmentState(ref, equipmentState) {
        update((s) => ({ ...s, bookings: s.bookings.map((b) => (b.ref === ref ? { ...b, equipmentState } : b)) }));
      },

      // ---- Admin tools ----
      setUser(id, patch) {
        update((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }));
      },
      addUser(user) {
        if (stateRef.current.users.some((u) => u.email.toLowerCase() === user.email.toLowerCase()))
          return { ok: false, message: 'That email is already in use.' };
        update((s) => ({ ...s, users: [...s.users, { id: `u-${Date.now()}`, ...user }] }));
        return { ok: true };
      },
      setFee(group, key, value) {
        update((s) => {
          const fees = structuredClone(s.fees);
          if (key === null) fees[group] = value;
          else fees[group][key] = value;
          return { ...s, fees };
        });
      },

      resetDemo() {
        const fresh = freshState();
        stateRef.current = fresh;
        setState(fresh);
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const user = state.users.find((u) => u.id === state.sessionUserId) || null;
  const value = useMemo(() => ({ state, user, ...actions }), [state, user, actions]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext);
