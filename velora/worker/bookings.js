import { addDays, at, basket, blocks, cleanName, cleanPhone, freeTimes, isDate, local, mergeTimes, overlaps, person, whoCan } from '../src/lib/schedule.js';
import { staff } from '../src/data/salon.js';
import { busy } from './calendar.js';
import { queue } from './outbox.js';
import { Fail, hexId, sign } from './util.js';

const TAKEN = () => new Fail(409, 'That time was just taken. Choose another one.', 'taken');
const row = (r) => r && { ...r, items: JSON.parse(r.items) };
export const find = async (env, id) => row(await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first());

/** Removes a booking's own time from calendar results, so it does not block its own change. */
export function without(list, own) {
  if (!own) return list;
  return list.flatMap(([a, b]) => (!overlaps(a, b, own[0], own[1]) ? [[a, b]] : [[a, Math.min(b, own[0])], [Math.max(a, own[1]), b]].filter(([x, y]) => x < y)));
}

export async function times(env, { ids, staffId, date, now = Date.now(), ignore }) {
  const plan = basket(ids);
  if (!plan || !isDate(date)) throw new Fail(400, 'Choose a service and a date.');
  const people = whoCan(ids).filter((p) => staffId === 'any' || p.id === staffId);
  if (!people.length) return [];
  let cal;
  const taken = await env.DB.prepare('SELECT staff, block FROM slots WHERE date = ? AND booking_id <> ?').bind(date, ignore?.id || '').all();
  try { cal = await busy(env, people.map((p) => p.id), date); } catch (e) {
    console.error('Calendar unavailable', e.message);
    throw new Fail(503, 'Free times are not loading. Call or WhatsApp us to book.', 'calendar');
  }
  return mergeTimes(people.map((who) => {
    const own = ignore && ignore.staff === who.id && ignore.date === date ? [ignore.start, ignore.end] : null;
    const list = [...without(cal[who.id], own), ...taken.results.filter((t) => t.staff === who.id).map((t) => [t.block, t.block + 15])];
    return [who.id, freeTimes({ who, date, mins: plan.mins, busy: list, now })];
  }));
}

/** Each barber's next free time today or tomorrow for a 15-minute visit. */
export async function next(env, now = Date.now()) {
  const today = local(now).date, out = Object.fromEntries(staff.map((p) => [p.id, null]));
  for (const date of [today, addDays(today, 1)]) {
    const [cal, taken] = await Promise.all([busy(env, staff.map((p) => p.id), date), env.DB.prepare('SELECT staff, block FROM slots WHERE date = ?').bind(date).all()]);
    for (const who of staff) {
      if (out[who.id]) continue;
      const t = freeTimes({ who, date, mins: 15, now, busy: [...cal[who.id], ...taken.results.filter((x) => x.staff === who.id).map((x) => [x.block, x.block + 15])] })[0];
      if (t !== undefined) out[who.id] = { date, start: t };
    }
  }
  return out;
}

const hold = (env, b) => env.DB.prepare(
  `INSERT INTO slots (staff, date, block, booking_id) SELECT ?, ?, value, ? FROM json_each(?) WHERE EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'booked')`,
).bind(b.staff, b.date, b.id, JSON.stringify(blocks(b.start, b.end)), b.id);
const conflict = (e) => /UNIQUE|constraint/i.test(e.message);

export async function book(env, input, user, now = Date.now()) {
  const name = cleanName(input.name), phone = cleanPhone(input.phone), plan = basket(input.services), requestId = String(input.requestId || '');
  if (!name) throw new Fail(400, 'Enter your name.', 'name');
  if (!phone) throw new Fail(400, 'Enter a 10-digit mobile number.', 'phone');
  if (!plan) throw new Fail(400, 'Choose at least one service.');
  if (!/^[\w-]{16,64}$/.test(requestId)) throw new Fail(400, 'Reload the page and try again.');
  const again = async () => row(await env.DB.prepare('SELECT * FROM bookings WHERE request_id = ?').bind(requestId).first());
  const old = await again();
  if (old) return old;
  const active = await env.DB.prepare("SELECT COUNT(*) n FROM bookings WHERE phone = ? AND status = 'booked' AND ends_at > ?").bind(phone, now).first();
  if (active.n >= 3) throw new Fail(429, 'This number already has 3 upcoming visits. Call us to add another.');
  const start = Number(input.start);
  const slot = (await times(env, { ids: input.services, staffId: input.staff, date: input.date, now })).find((t) => t.start === start);
  if (!slot) throw TAKEN();
  for (const staffId of slot.staff) {
    const b = { id: hexId(), name, phone, staff: staffId, date: input.date, start, end: start + plan.mins, items: plan.items, price: plan.price, status: 'booked' };
    try {
      await env.DB.batch([
        env.DB.prepare('INSERT INTO bookings (id, request_id, user_id, name, phone, staff, date, start, "end", ends_at, items, price, created) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(b.id, requestId, user?.id ?? null, name, phone, b.staff, b.date, b.start, b.end, at(b.date, b.end), JSON.stringify(b.items), b.price, now),
        hold(env, b), ...(await queue(env, 'new', b, null, now)),
      ]);
      return b;
    } catch (e) {
      if (!conflict(e)) throw e;
      const same = await again();
      if (same) return same;
    }
  }
  throw TAKEN();
}

const open = (b, now) => { if (b.status !== 'booked' || at(b.date, b.start) <= now) throw new Fail(409, 'This visit can no longer be changed. Call us for help.'); };

export async function cancel(env, b, now = Date.now()) {
  if (b.status === 'cancelled') return b;
  open(b, now);
  const done = { ...b, status: 'cancelled' };
  const [r] = await env.DB.batch([
    env.DB.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status = 'booked' AND staff = ? AND date = ? AND start = ?").bind(b.id, b.staff, b.date, b.start),
    env.DB.prepare("DELETE FROM slots WHERE booking_id = ? AND EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = 'cancelled')").bind(b.id, b.id),
    ...(await queue(env, 'cancelled', done, null, now)),
  ]);
  if (!r.meta.changes) throw new Fail(409, 'This visit was changed somewhere else. Reload the page.');
  return done;
}

export async function change(env, b, input, now = Date.now()) {
  open(b, now);
  const start = Number(input.start), ids = b.items.map((s) => s.id);
  const slot = (await times(env, { ids, staffId: input.staff, date: input.date, now, ignore: b })).find((t) => t.start === start);
  if (!slot) throw TAKEN();
  const staffId = slot.staff.includes(b.staff) ? b.staff : slot.staff[0];
  const n = { ...b, staff: staffId, date: input.date, start, end: start + (b.end - b.start) };
  if (n.staff === b.staff && n.date === b.date && n.start === b.start) return b;
  try {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM slots WHERE booking_id = ?').bind(b.id),
      hold(env, n),
      env.DB.prepare(`UPDATE bookings SET staff = ?, date = ?, start = ?, "end" = ?, ends_at = ? WHERE id = ? AND status = 'booked'`).bind(n.staff, n.date, n.start, n.end, at(n.date, n.end), b.id),
      ...(await queue(env, 'changed', n, n.staff !== b.staff ? b.staff : null, now)),
    ]);
  } catch (e) { if (conflict(e)) throw TAKEN(); throw e; }
  const saved = await find(env, b.id);
  if (saved.status !== 'booked') throw new Fail(409, 'This visit was cancelled.');
  return saved;
}

export async function staffUpdate(env, b, input, now = Date.now()) {
  if (b.status === 'cancelled') throw new Fail(409, 'This visit was cancelled.');
  if (at(b.date, b.start) > now) throw new Fail(409, 'You can update this after the visit starts.');
  if (input.noShow === true) await env.DB.prepare("UPDATE bookings SET status = 'noshow' WHERE id = ?").bind(b.id).run();
  else {
    const price = Number(input.price);
    if (!Number.isInteger(price) || price < 0 || price > 100000) throw new Fail(400, 'Enter the amount in whole rupees.');
    await env.DB.prepare("UPDATE bookings SET price = ?, status = 'booked' WHERE id = ?").bind(price, b.id).run();
  }
  return find(env, b.id);
}

export async function history(env, user, now = Date.now()) {
  const { results } = await env.DB.prepare("SELECT * FROM bookings WHERE user_id = ? AND status = 'booked' ORDER BY ends_at DESC LIMIT 100").bind(user.id).all();
  const all = await Promise.all(results.map((r) => publicView(env, row(r))));
  return { upcoming: all.filter((b) => b.endsAt > now).reverse(), past: all.filter((b) => b.endsAt <= now) };
}

export async function publicView(env, b) {
  return { id: b.id, code: await sign(env, 'guest', b.id), name: b.name, staff: b.staff, barber: person(b.staff)?.name || 'Our team', date: b.date, start: b.start, end: b.end, endsAt: at(b.date, b.end), items: b.items, price: b.price, status: b.status };
}
