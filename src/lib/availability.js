// Availability rules checked against the demo data (Need 4: no conflicts).
import { CAREGIVERS, EQUIPMENT, ROOM_HOURS, SHUTTLE_SEATS } from '../data/seed.js';
import { overlaps } from './util.js';

const active = (b) => b.status !== 'Canceled';

/** Bookings that occupy a room (room bookings and packages that include a room). */
export function roomBookings(bookings, roomId, date) {
  return bookings.filter((b) => active(b) && b.meta?.roomId === roomId && b.date === date);
}

export function roomConflict(bookings, roomId, date, start, hours) {
  if (start < ROOM_HOURS.open || start + hours * 60 > ROOM_HOURS.close) return 'The building is open 8:00 AM–9:00 PM.';
  const clash = roomBookings(bookings, roomId, date).find((b) => overlaps(start, hours, b.start, b.meta.hours));
  if (clash) return `Already booked ${formatSpan(clash.start, clash.meta.hours)} on this date. Choose another time or date.`;
  return null;
}

/** True when the room has no free 1-hour slot left that day. */
export function roomFullyBooked(bookings, roomId, date) {
  const taken = roomBookings(bookings, roomId, date).reduce((sum, b) => sum + b.meta.hours, 0);
  return taken >= (ROOM_HOURS.close - ROOM_HOURS.open) / 60;
}

export function equipmentLeft(bookings, equipmentId, date) {
  const item = EQUIPMENT.find((e) => e.id === equipmentId);
  const used = bookings.filter((b) => active(b) && b.date === date && (b.meta?.equipment || []).includes(equipmentId)).length;
  return item.stock - used;
}

export function caregiverAvailable(bookings, caregiverId, date, start, hours) {
  return !bookings.some(
    (b) => active(b) && b.meta?.caregiverId === caregiverId && b.date === date && overlaps(start, hours, b.start, b.meta.hours),
  );
}
export const anyCaregiverFree = (bookings, date, start, hours) =>
  CAREGIVERS.some((c) => caregiverAvailable(bookings, c.id, date, start, hours));

export const shuttleSeatsLeft = (load, date, time) => SHUTTLE_SEATS - (load[`${date}|${time}`] || 0);

function formatSpan(start, hours) {
  const f = (m) => {
    const h = Math.floor(m / 60);
    return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  };
  return `${f(start)}–${f(start + hours * 60)}`;
}
