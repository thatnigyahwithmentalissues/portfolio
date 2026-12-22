import { params } from '../src/lib/messages.js';
import { sync } from './calendar.js';
import { contacts, dry, sign } from './util.js';
import { send } from './whatsapp.js';

/** Statements that queue calendar and WhatsApp work, saved together with the booking itself. */
export async function queue(env, kind, b, previousStaff, now = Date.now()) {
  const link = `?id=${b.id}&t=${await sign(env, 'staff', b.id)}&staff=1`;
  const c = contacts(env), people = [...new Set(['owner', b.staff, previousStaff].filter(Boolean))];
  const add = (type, target, payload) => env.DB.prepare(
    'INSERT INTO outbox (booking_id, kind, target, payload, next_at) SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM bookings WHERE id = ? AND status = ?)',
  ).bind(b.id, type, target, payload, now, b.id, kind === 'cancelled' ? 'cancelled' : 'booked');
  const phones = new Set();
  const out = people.map((t) => add('calendar', t, null));
  for (const t of people) {
    const phone = c[t]?.phone;
    if (phone && phones.has(phone)) continue; // the owner may also be the barber
    phones.add(phone);
    const k = t === previousStaff && t !== b.staff ? 'cancelled' : kind;
    out.push(add('whatsapp', t, JSON.stringify({ kind: k, params: params(b), link })));
  }
  return out;
}

export async function flush(env, now = Date.now()) {
  const { results } = await env.DB.prepare('SELECT * FROM outbox WHERE done_at IS NULL AND next_at <= ? AND attempts < 8 ORDER BY id LIMIT 10').bind(now).all();
  for (const job of results) {
    // Claim it first, so two runs at the same moment cannot both send it.
    const wait = now + Math.min(60, 2 ** job.attempts) * 60000;
    const claim = await env.DB.prepare('UPDATE outbox SET attempts = attempts + 1, next_at = ? WHERE id = ? AND attempts = ? AND done_at IS NULL').bind(wait, job.id, job.attempts).run();
    if (!claim.meta.changes) continue;
    try {
      if (!dry(env)) {
        if (job.kind === 'calendar') {
          const row = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(job.booking_id).first();
          if (row) await sync(env, { ...row, items: JSON.parse(row.items) }, job.target);
        } else await send(env, job.target, JSON.parse(job.payload));
      }
      await env.DB.prepare('UPDATE outbox SET done_at = ?, payload = NULL, error = NULL WHERE id = ?').bind(now, job.id).run();
    } catch (e) {
      console.error('Delivery failed', job.id, job.kind, e.message);
      await env.DB.prepare('UPDATE outbox SET error = ? WHERE id = ?').bind(String(e.message).slice(0, 200), job.id).run();
    }
  }
}
export async function tidy(env, now = Date.now()) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM hits WHERE hour < ?').bind(Math.floor(now / 3600e3) - 2),
    env.DB.prepare('DELETE FROM outbox WHERE done_at < ?').bind(now - 7 * 864e5),
  ]);
}
