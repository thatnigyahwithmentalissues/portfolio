import test from 'node:test';
import assert from 'node:assert/strict';
import { book, cancel, change, find, history, staffUpdate, times, without } from '../worker/bookings.js';
import { deleteAccount } from '../worker/auth.js';
import { flush } from '../worker/outbox.js';
import { handle } from '../worker/index.js';
import { sign } from '../worker/util.js';
import { at } from '../src/lib/schedule.js';
import { DAY, NOW, count, makeEnv, order } from './helpers.js';
const status = (s) => (e) => e.status === s;

test('a booking takes its slots and nobody else can have them', async () => {
  const env = makeEnv(), b = await book(env, order({ services: ['cut', 'shave'] }), null, NOW);
  assert.equal(b.price, 370); assert.equal(b.end - b.start, 45); assert.equal(await count(env, 'slots'), 3);
  await assert.rejects(book(env, order({ start: 690 }), null, NOW), status(409));
  await book(env, order({ start: 705 }), null, NOW);
});
test('the server ignores a price sent by the browser', async () => {
  const env = makeEnv(); assert.equal((await book(env, order({ price: 1 }), null, NOW)).price, 250);
});
test('20 people wanting one slot: one gets it', async () => {
  const env = makeEnv(), r = await Promise.allSettled(Array.from({ length: 20 }, () => book(env, order(), null, NOW)));
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1); assert.equal(await count(env, 'bookings'), 1);
});
test('anyone free uses each capable barber once', async () => {
  const env = makeEnv(), got = [];
  for (let i = 0; i < 2; i++) got.push((await book(env, order({ staff: 'any' }), null, NOW)).staff);
  assert.deepEqual(got.sort(), ['imran', 'rekha']);
  await assert.rejects(book(env, order({ staff: 'any' }), null, NOW), status(409));
});
test('sending the same request twice makes one booking', async () => {
  const env = makeEnv(), o = order(), a = await book(env, o, null, NOW), b = await book(env, o, null, NOW);
  assert.equal(a.id, b.id); assert.equal(await count(env, 'bookings'), 1); assert.equal(await count(env, 'outbox'), 4);
});
test('one phone number can hold three visits', async () => {
  const env = makeEnv(), phone = '9876543210';
  for (const start of [600, 660, 720]) await book(env, order({ phone, start }), null, NOW);
  await assert.rejects(book(env, order({ phone, start: 900 }), null, NOW), status(429));
});
test('wrong barber, wrong time and bad details are refused', async () => {
  const env = makeEnv();
  await assert.rejects(book(env, order({ services: ['facial'] }), null, NOW), status(409));
  await assert.rejects(book(env, order({ start: 661 }), null, NOW), status(409));
  await assert.rejects(book(env, order({ name: '<b>x</b>' }), null, NOW), status(400));
  await assert.rejects(book(env, order({ phone: '123' }), null, NOW), status(400));
});
test('cancelling frees the time and tells both people', async () => {
  const env = makeEnv(), b = await book(env, order(), null, NOW);
  await cancel(env, b, NOW); assert.equal(await count(env, 'slots'), 0);
  assert.equal(await count(env, 'outbox', "kind = 'whatsapp' AND payload LIKE '%cancelled%'"), 2);
  await book(env, order(), null, NOW);
});
test('changing time can overlap itself, and a failed change keeps the old time', async () => {
  const env = makeEnv(), b = await book(env, order(), null, NOW);
  const moved = await change(env, b, { staff: 'imran', date: DAY, start: 675 }, NOW);
  assert.equal(moved.start, 675); assert.equal(await count(env, 'slots'), 2);
  await book(env, order({ start: 900 }), null, NOW);
  await assert.rejects(change(env, moved, { staff: 'imran', date: DAY, start: 900 }, NOW), status(409));
  assert.equal((await find(env, b.id)).start, 675); assert.equal(await count(env, 'slots', `booking_id = '${b.id}'`), 2);
});
test('switching barber cancels with the first one', async () => {
  const env = makeEnv(), b = await book(env, order(), null, NOW);
  await env.DB.prepare('DELETE FROM outbox').run();
  await change(env, b, { staff: 'rekha', date: DAY, start: 660 }, NOW);
  const { results } = await env.DB.prepare("SELECT target, payload FROM outbox WHERE kind = 'whatsapp'").all();
  assert.deepEqual(Object.fromEntries(results.map((r) => [r.target, JSON.parse(r.payload).kind])), { owner: 'changed', rekha: 'changed', imran: 'cancelled' });
});
test('history keeps booked prices, hides cancelled and no-show, and is private', async () => {
  const env = makeEnv(), a = { id: 'a' }, later = at(DAY, 1200);
  const one = await book(env, order({ services: ['cut', 'shave'] }), a, NOW), two = await book(env, order({ start: 780 }), a, NOW), gone = await book(env, order({ start: 900 }), a, NOW);
  await cancel(env, gone, NOW);
  assert.equal((await history(env, a, NOW)).upcoming.length, 2);
  const past = (await history(env, a, later)).past;
  assert.deepEqual(past.map((b) => b.price), [250, 370]); assert.deepEqual(past[1].items.map((s) => s.name), ['Haircut', 'Shave']);
  assert.equal((await history(env, { id: 'b' }, later)).past.length, 0);
  await assert.rejects(staffUpdate(env, one, { price: 300 }, NOW), status(409));
  await staffUpdate(env, one, { price: 300 }, later); await staffUpdate(env, two, { noShow: true }, later);
  assert.deepEqual((await history(env, a, later)).past.map((b) => b.price), [300]);
  await deleteAccount(env, a, later);
  assert.equal(await count(env, 'bookings', 'user_id IS NOT NULL'), 0); assert.equal((await find(env, one.id)).phone, '');
});
test('private links cannot be guessed or swapped between roles', async () => {
  const env = makeEnv(), b = await book(env, order(), null, NOW), ctx = { waitUntil() {} };
  const get = (path, code) => handle(new Request(`https://v.test/api/${path}?id=${b.id}&code=${code}`), env, ctx, NOW);
  assert.equal((await get('visit', await sign(env, 'guest', b.id))).status, 200);
  await assert.rejects(get('visit', 'AAAA'), status(404));
  await assert.rejects(get('staff', await sign(env, 'guest', b.id)), status(404));
  await assert.rejects(handle(new Request('https://v.test/api/logout', { method: 'POST', headers: { origin: 'https://evil.test' } }), env, ctx, NOW), status(403));
});
test('own calendar time is removed from busy results', () => {
  assert.deepEqual(without([[600, 720]], [630, 660]), [[600, 630], [660, 720]]); assert.deepEqual(without([[630, 660]], [630, 660]), []);
});

// Live mode against fake Google and Meta servers
const { privateKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const pem = `-----BEGIN PRIVATE KEY-----\\n${Buffer.from(await crypto.subtle.exportKey('pkcs8', privateKey)).toString('base64')}\\n-----END PRIVATE KEY-----`;
function fake(t, opt = {}) {
  const s = { events: new Map(), sent: [], busy: opt.busy || [], down: false, waDown: false }, real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url), j = (d, status = 200) => new Response(status === 204 ? null : JSON.stringify(d), { status }), m = init.method || 'GET';
    if (u.includes('oauth2.googleapis.com')) return j({ access_token: 'x', expires_in: 3600 });
    if (u.includes('graph.facebook.com')) { if (s.waDown) return j({}, 500); s.sent.push(JSON.parse(init.body)); return j({}); }
    if (s.down) return j({}, 500);
    if (u.endsWith('/freeBusy')) return j({ calendars: Object.fromEntries(JSON.parse(init.body).items.map((i) => [i.id, { busy: s.busy }])) });
    const [, cal, , id] = new URL(u).pathname.split('/calendar/v3')[1].split('/').filter(Boolean).map(decodeURIComponent).concat('').slice(0, 4);
    const key = (x) => `${cal}/${x}`;
    if (m === 'POST') { const e = JSON.parse(init.body); s.events.set(key(e.id), e); return j(e); }
    if (!s.events.has(key(id))) return j({}, 404);
    if (m === 'DELETE') { s.events.delete(key(id)); return j(null, 204); }
    s.events.set(key(id), JSON.parse(init.body)); return j({});
  };
  return s;
}
const live = () => makeEnv({ DRY_RUN: '0', GOOGLE_SA_EMAIL: `${Math.random()}@sa`, GOOGLE_SA_KEY: pem, WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_ID: '1' });

test('live: two calendar entries and two WhatsApp messages, then changed and cancelled', async (t) => {
  const s = fake(t), env = live(), b = await book(env, order(), null, NOW);
  await flush(env, NOW);
  assert.deepEqual([...s.events.keys()].map((k) => k.split('/')[0]).sort(), ['imran@x', 'owner@x']);
  assert.deepEqual(s.sent.map((m) => m.to).sort(), ['911', '912']);
  assert.deepEqual(s.sent[0].template.components[0].parameters.slice(0, 3).map((p) => p.text), ['Haircut', 'Imran', 'Thursday, 24 December, 11:00 am']);
  const c = await change(env, b, { staff: 'rekha', date: DAY, start: 720 }, NOW);
  await flush(env, NOW);
  assert.deepEqual([...s.events.keys()].map((k) => k.split('/')[0]).sort(), ['owner@x', 'rekha@x']);
  await cancel(env, c, NOW); await flush(env, NOW);
  assert.equal(s.events.size, 0);
});
test('live: a barber blocking calendar time removes it from the site', async (t) => {
  fake(t, { busy: [{ start: new Date(at(DAY, 660)).toISOString(), end: new Date(at(DAY, 720)).toISOString() }] });
  const got = (await times(live(), { ids: ['cut'], staffId: 'imran', date: DAY, now: NOW })).map((x) => x.start);
  assert.ok(got.includes(630)); assert.ok(!got.includes(645)); assert.ok(!got.includes(705)); assert.ok(got.includes(720));
});
test('live: failed messages retry later without repeating the ones that worked', async (t) => {
  const s = fake(t), env = live(); await book(env, order(), null, NOW);
  s.waDown = true; await flush(env, NOW); assert.equal(s.events.size, 2); assert.equal(s.sent.length, 0);
  s.waDown = false; await flush(env, NOW); assert.equal(s.sent.length, 0);
  await Promise.all([flush(env, NOW + 61000), flush(env, NOW + 61000)]); assert.equal(s.sent.length, 2);
  await flush(env, NOW + 3600e3); assert.equal(s.sent.length, 2); assert.equal(s.events.size, 2);
});
test('live: no booking is taken while calendars are unreachable', async (t) => {
  const s = fake(t), env = live(); s.down = true;
  await assert.rejects(book(env, order(), null, NOW), status(503)); assert.equal(await count(env, 'bookings'), 0);
});
