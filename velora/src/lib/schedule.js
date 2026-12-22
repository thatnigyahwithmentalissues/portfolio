// Booking rules shared by the server and the browser demo. All dates and times are India time.
import { salon, services, staff } from '../data/salon.js';

export const BLOCK = 15;
const OFFSET = 330 * 60000; // India has no daylight saving

export const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const clock = (min) => `${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, '0')} ${min >= 720 ? 'pm' : 'am'}`;
export const at = (date, min) => Date.parse(`${date}T00:00:00Z`) - OFFSET + min * 60000;
export function local(ms) {
  const d = new Date(ms + OFFSET);
  return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
export const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const niceDate = (date) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
export const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const duration = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`);
export const overlaps = (a, b, c, d) => a < d && c < b;
export const blocks = (start, end) => Array.from({ length: Math.ceil((end - start) / BLOCK) }, (_, i) => start + i * BLOCK);

export function isDate(date) {
  return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) && addDays(date, 0) === date;
}

/** Turns service ids into a priced list, or null if anything is unknown or repeated. */
export function basket(ids) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 6 || new Set(ids).size !== ids.length) return null;
  const items = ids.map((id) => services.find((s) => s.id === id));
  if (items.some((s) => !s)) return null;
  return {
    items: items.map(({ id, name, price }) => ({ id, name, price })),
    price: items.reduce((n, s) => n + s.price, 0),
    mins: items.reduce((n, s) => n + s.mins, 0),
  };
}

export const whoCan = (ids) => staff.filter((p) => ids.every((id) => p.does.includes(id)));
export const person = (id) => staff.find((p) => p.id === id);

/** Free start times (minutes since midnight). busy is a list of [startMin, endMin] on that date. */
export function freeTimes({ who, date, mins, busy = [], now = Date.now() }) {
  const today = local(now).date;
  if (!isDate(date) || date < today || date > addDays(today, salon.bookingDays - 1)) return [];
  if (who.off.includes(weekday(date))) return [];
  const blocked = [...busy, ...who.breaks.map(([a, b]) => [toMin(a), toMin(b)])];
  const out = [];
  for (const [open, close] of salon.hours[weekday(date)] || []) {
    for (let s = toMin(open); s + mins <= toMin(close); s += BLOCK) {
      if (at(date, s) < now + salon.noticeMinutes * 60000) continue;
      if (!blocked.some(([a, b]) => overlaps(s, s + mins, a, b))) out.push(s);
    }
  }
  return out;
}

/** Merges each person's free times into [{ start, staff: [ids] }]. */
export function mergeTimes(perStaff) {
  const map = new Map();
  for (const [id, times] of perStaff) for (const t of times) map.set(t, [...(map.get(t) || []), id]);
  return [...map].sort((a, b) => a[0] - b[0]).map(([start, ids]) => ({ start, staff: ids }));
}

export function cleanName(v) {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s.length >= 2 && s.length <= 60 && !/[<>\p{Cc}]/u.test(s) ? s : null;
}
/** Accepts 10-digit Indian mobiles with an optional 0, 91 or +91. */
export function cleanPhone(v) {
  const m = String(v ?? '').replace(/[\s()-]/g, '').match(/^(?:\+?91|0)?([6-9]\d{9})$/);
  return m ? `91${m[1]}` : null;
}
