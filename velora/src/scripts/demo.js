// Demo only: bookings live in this browser for 2 hours, the sample account for 24. Nothing is sent anywhere.
import { staff } from '../data/salon.js';
import { calendarEvent, whatsappText } from '../lib/messages.js';
import { addDays, at, basket, cleanName, cleanPhone, clock, freeTimes, local, mergeTimes, niceDate, person, weekday, whoCan } from '../lib/schedule.js';
import { salon } from '../data/salon.js';
const KEY = 'velora-demo';
let memory = null; // used when the browser blocks storage
const fail = (message, code) => { throw Object.assign(new Error(message), { code }); };
function load() {
  let s = memory;
  try { s = JSON.parse(localStorage.getItem(KEY)) || s; } catch {}
  s ||= { bookings: [], user: null };
  const now = Date.now();
  s.bookings = s.bookings.filter((b) => b.created > now - 72e5);
  if (s.user && s.user.at < now - 864e5) s.user = null;
  return s;
}
function save(s) { memory = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }

/** Made-up bookings from other customers, the same for everyone on the same day. */
function others(id, date) {
  let n = [...(id + date)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const out = [];
  for (let t = 600; t < 1170; t += 45) { n = (n * 1103515245 + 12345) >>> 0; if ((n >>> 16) % 5 < 2) out.push([t, t + 30]); }
  return out;
}
const busy = (s, id, date, ignore) => [...others(id, date), ...s.bookings.filter((b) => b.status === 'booked' && b.staff === id && b.date === date && b.id !== ignore).map((b) => [b.start, b.end])];
const times = (s, ids, staffId, date, ignore) => mergeTimes(whoCan(ids).filter((p) => staffId === 'any' || p.id === staffId).map((who) => [who.id, freeTimes({ who, date, mins: basket(ids).mins, busy: busy(s, who.id, date, ignore) })]));
const view = (b) => ({ ...b, code: 'demo', barber: person(b.staff).name, endsAt: at(b.date, b.end) });
function preview(kind, b, contact, before) {
  const full = { ...b, ...contact }, e = calendarEvent(full), what = kind === 'cancelled' ? 'Removed from' : kind === 'changed' ? 'Updated in' : 'Added to';
  const moved = before && before.staff !== b.staff;
  const list = [['owner', kind], [person(b.staff).name, kind], ...(moved ? [[person(before.staff).name, 'cancelled']] : [])];
  return [
    ...list.map(([to, k]) => ({ title: `WhatsApp to ${to === 'owner' ? 'the owner' : to}`, text: whatsappText(k, full) })),
    { title: `Google Calendar: ${what.toLowerCase()} the owner's and ${person(b.staff).name}'s calendars`, text: `${e.summary}\n${niceDate(b.date)}, ${clock(b.start)} to ${clock(b.end)}` },
  ];
}
const sample = { name: 'Demo customer', phone: '910000000000' };
function examples() {
  let d = local(Date.now()).date;
  return [[9, ['cut', 'shave'], 'imran'], [34, ['cleanup'], 'rekha']].map(([ago, ids, who], i) => {
    let date = addDays(d, -ago);
    while (!salon.hours[weekday(date)].length || person(who).off.includes(weekday(date))) date = addDays(date, -1);
    const p = basket(ids);
    return view({ id: `example${i}`, staff: who, date, start: 660, end: 660 + p.mins, items: p.items, price: p.price, status: 'booked', example: true });
  });
}

export async function demo(method, path, d = {}) {
  await new Promise((r) => setTimeout(r, 180));
  const s = load(), now = Date.now();
  const mine = () => s.bookings.find((b) => b.id === d.id) || fail('This demo visit has expired. Demo bookings last 2 hours.');
  const changeable = (b) => { if (b.status !== 'booked' || at(b.date, b.start) <= now) fail('This visit can no longer be changed.'); };
  switch (`${method} ${path}`) {
    case 'GET /config': return { googleClientId: import.meta.env.PUBLIC_GOOGLE_CLIENT_ID || null, turnstileKey: null };
    case 'GET /times': { const ids = d.services.split(','); if (!basket(ids)) fail('Choose a service.'); return { times: times(s, ids, d.staff, d.date) }; }
    case 'GET /next': {
      const today = local(now).date;
      return { next: Object.fromEntries(staff.map((who) => { for (const date of [today, addDays(today, 1)]) { const t = freeTimes({ who, date, mins: 15, busy: busy(s, who.id, date) })[0]; if (t !== undefined) return [who.id, { date, start: t }]; } return [who.id, null]; })) };
    }
    case 'POST /book': {
      const name = cleanName(d.name), phone = cleanPhone(d.phone), p = basket(d.services);
      if (!name) fail('Enter your name.', 'name');
      if (!phone) fail('Enter a 10-digit mobile number.', 'phone');
      const old = s.bookings.find((b) => b.id === d.requestId);
      if (old) return { visit: view(old), preview: preview('new', old, { name, phone }) };
      const slot = times(s, d.services, d.staff, d.date).find((t) => t.start === d.start) || fail('That time was just taken. Choose another one.', 'taken');
      const b = { id: d.requestId, staff: slot.staff[0], date: d.date, start: d.start, end: d.start + p.mins, items: p.items, price: p.price, status: 'booked', created: now, mine: !!s.user };
      s.bookings.push(b); save(s);
      return { visit: view(b), preview: preview('new', b, { name, phone }) };
    }
    case 'GET /visit': return { visit: view(mine()) };
    case 'GET /visit/times': { const b = mine(); return { times: times(s, b.items.map((x) => x.id), d.staff, d.date, b.id) }; }
    case 'POST /visit/cancel': { const b = mine(); changeable(b); b.status = 'cancelled'; save(s); return { visit: view(b), preview: preview('cancelled', b, sample) }; }
    case 'POST /visit/change': {
      const b = mine(), before = { ...b }; changeable(b);
      const slot = times(s, b.items.map((x) => x.id), d.staff, d.date, b.id).find((t) => t.start === d.start) || fail('That time was just taken. Choose another one.', 'taken');
      Object.assign(b, { staff: slot.staff.includes(b.staff) ? b.staff : slot.staff[0], date: d.date, end: d.start + b.end - b.start, start: d.start }); save(s);
      return { visit: view(b), preview: preview('changed', b, sample, before) };
    }
    case 'POST /login': {
      let name = 'Asha';
      if (d.credential) try { name = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(d.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))).given_name || 'Guest'; } catch { fail('Google could not confirm this login. Try again.'); }
      s.user = { name, at: now }; save(s); return { user: { name } };
    }
    case 'POST /logout': s.user = null; save(s); return { ok: true };
    case 'POST /me/delete': s.user = null; s.bookings = s.bookings.filter((b) => !b.mine); save(s); return { ok: true };
    case 'GET /me': return { user: s.user && { name: s.user.name } };
    case 'GET /history': {
      if (!s.user) fail('Log in to see your visits.', 'login');
      const all = s.bookings.filter((b) => b.mine && b.status === 'booked').map(view).sort((a, b) => a.endsAt - b.endsAt);
      return { upcoming: all.filter((b) => b.endsAt > now), past: [...all.filter((b) => b.endsAt <= now).reverse(), ...examples()] };
    }
    default: return fail('Not found.');
  }
}
