import { calendarEvent } from '../src/lib/messages.js';
import { at } from '../src/lib/schedule.js';
import { b64, contacts, dry, unb64 } from './util.js';
const API = 'https://www.googleapis.com/calendar/v3';
let cached = { until: 0 };

async function token(env) {
  if (cached.until > Date.now() && cached.for === env.GOOGLE_SA_EMAIL) return cached.value;
  const now = Math.floor(Date.now() / 1000), text = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));
  const body = `${text({ alg: 'RS256', typ: 'JWT' })}.${text({ iss: env.GOOGLE_SA_EMAIL, scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.freebusy', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const pem = env.GOOGLE_SA_KEY.replace(/\\n/g, '\n').replace(/-----[^-]+-----|\s/g, '');
  const key = await crypto.subtle.importKey('pkcs8', unb64(pem), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const assertion = `${body}.${b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body)))}`;
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }) });
  if (!r.ok) throw new Error(`Google token ${r.status}`);
  const d = await r.json();
  cached = { value: d.access_token, until: Date.now() + (d.expires_in - 120) * 1000, for: env.GOOGLE_SA_EMAIL };
  return cached.value;
}
const call = async (env, path, init = {}) => fetch(API + path, { ...init, headers: { authorization: `Bearer ${await token(env)}`, 'content-type': 'application/json' } });

/** Busy minutes on one date for each barber: { imran: [[600, 660]] }. Throws if Google cannot answer. */
export async function busy(env, staffIds, date) {
  const out = Object.fromEntries(staffIds.map((id) => [id, []]));
  if (dry(env)) return out;
  const c = contacts(env), from = at(date, 0);
  for (const id of staffIds) if (!c[id]?.calendar) throw new Error(`No calendar set for ${id}`);
  const r = await call(env, '/freeBusy', { method: 'POST', body: JSON.stringify({ timeMin: new Date(from).toISOString(), timeMax: new Date(from + 864e5).toISOString(), items: staffIds.map((id) => ({ id: c[id].calendar })) }) });
  if (!r.ok) throw new Error(`Calendar read ${r.status}`);
  const { calendars } = await r.json();
  for (const id of staffIds) {
    const cal = calendars[c[id].calendar];
    if (!cal || cal.errors?.length) throw new Error(`Calendar for ${id} is not shared`);
    out[id] = cal.busy.map((b) => [Math.floor((Date.parse(b.start) - from) / 60000), Math.ceil((Date.parse(b.end) - from) / 60000)]);
  }
  return out;
}

/** Makes one calendar match the booking. Event ids come from the booking, so a retry never adds a second entry. */
export async function sync(env, b, target) {
  const calendar = contacts(env)[target]?.calendar;
  if (!calendar) throw new Error(`No calendar set for ${target}`);
  const base = `/calendars/${encodeURIComponent(calendar)}/events`;
  const id = b.id + [...target].map((c) => c.charCodeAt(0).toString(16)).join('');
  const keep = b.status !== 'cancelled' && (target === 'owner' || target === b.staff);
  if (!keep) {
    const r = await call(env, `${base}/${id}`, { method: 'DELETE' });
    if (!r.ok && r.status !== 404 && r.status !== 410) throw new Error(`Calendar delete ${r.status}`);
    return;
  }
  const event = { ...calendarEvent(b), status: 'confirmed' };
  let r = await call(env, `${base}/${id}`, { method: 'PATCH', body: JSON.stringify(event) });
  if (r.status === 404) r = await call(env, base, { method: 'POST', body: JSON.stringify({ id, ...event }) });
  if (!r.ok) throw new Error(`Calendar write ${r.status}`);
}
