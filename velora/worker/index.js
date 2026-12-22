import { cookie, currentUser, deleteAccount, login, logout } from './auth.js';
import { book, cancel, change, find, history, next, publicView, staffUpdate, times } from './bookings.js';
import { flush, tidy } from './outbox.js';
import { Fail, sha, verify } from './util.js';

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

async function limit(env, req, what, max, now) {
  const key = `${what}:${await sha(`${env.LINK_SECRET}${req.headers.get('cf-connecting-ip') || 'local'}`)}`;
  const r = await env.DB.prepare('INSERT INTO hits (key, hour, n) VALUES (?,?,1) ON CONFLICT(key, hour) DO UPDATE SET n = n + 1 RETURNING n').bind(key, Math.floor(now / 3600e3)).first();
  if (r.n > max) throw new Fail(429, 'Too many tries. Wait an hour, or call us.');
}
async function human(env, req, token) {
  if (!env.TURNSTILE_SECRET) return;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(token || ''), remoteip: req.headers.get('cf-connecting-ip') || '' }) });
  if (!(await r.json()).success) throw new Fail(403, 'The spam check did not pass. Reload the page and try again.');
}
async function visit(env, role, q) {
  const id = String(q.id || '');
  const b = /^[0-9a-f]{32}$/.test(id) && (await verify(env, role, id, q.code)) ? await find(env, id) : null;
  if (!b) throw new Fail(404, 'This link does not match a visit.');
  return b;
}

export async function handle(req, env, ctx, now = Date.now()) {
  const url = new URL(req.url), q = Object.fromEntries(url.searchParams), route = `${req.method} ${url.pathname.replace(/^\/api/, '')}`;
  let body = {};
  if (req.method === 'POST') {
    if (req.headers.get('origin') !== url.origin) throw new Fail(403, 'Open the salon website to do this.');
    const raw = await req.text();
    if (raw.length > 8000) throw new Fail(413, 'That is too much data.');
    try { body = JSON.parse(raw || '{}') || {}; } catch { throw new Fail(400, 'That request was not readable.'); }
  }
  const deliver = () => ctx.waitUntil(flush(env, now));
  switch (route) {
    case 'GET /config': return json({ googleClientId: env.GOOGLE_CLIENT_ID || null, turnstileKey: env.TURNSTILE_KEY || null });
    case 'GET /times': {
      await limit(env, req, 'times', 600, now);
      return json({ times: await times(env, { ids: String(q.services || '').split(','), staffId: q.staff || 'any', date: q.date, now }) });
    }
    case 'GET /next': await limit(env, req, 'times', 600, now); return json({ next: await next(env, now) });
    case 'POST /book': {
      await limit(env, req, 'book', 12, now);
      await human(env, req, body.turnstile);
      const b = await book(env, body, await currentUser(env, req, now), now);
      deliver();
      return json({ visit: await publicView(env, b) });
    }
    case 'GET /visit': return json({ visit: await publicView(env, await visit(env, 'guest', q)) });
    case 'GET /visit/times': {
      await limit(env, req, 'times', 600, now);
      const b = await visit(env, 'guest', q);
      return json({ times: await times(env, { ids: b.items.map((s) => s.id), staffId: q.staff || 'any', date: q.date, now, ignore: b }) });
    }
    case 'POST /visit/cancel': { const b = await cancel(env, await visit(env, 'guest', body), now); deliver(); return json({ visit: await publicView(env, b) }); }
    case 'POST /visit/change': { await limit(env, req, 'change', 20, now); const b = await change(env, await visit(env, 'guest', body), body, now); deliver(); return json({ visit: await publicView(env, b) }); }
    case 'GET /staff': { const { code, ...v } = await publicView(env, await visit(env, 'staff', q)); return json({ visit: v }); }
    case 'POST /staff': { const { code, ...v } = await publicView(env, await staffUpdate(env, await visit(env, 'staff', body), body, now)); return json({ visit: v }); }
    case 'POST /login': { await limit(env, req, 'login', 30, now); const r = await login(env, body.credential, now); return json({ user: { name: r.user.name } }, 200, { 'set-cookie': r.cookie }); }
    case 'POST /logout': await logout(env, req); return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
    case 'GET /me': { const u = await currentUser(env, req, now); return json({ user: u && { name: u.name } }); }
    case 'GET /history': { const u = await currentUser(env, req, now); if (!u) throw new Fail(401, 'Log in to see your visits.'); return json(await history(env, u, now)); }
    case 'POST /me/delete': { const u = await currentUser(env, req, now); if (!u) throw new Fail(401, 'Log in first.'); await deleteAccount(env, u, now); return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) }); }
    default: throw new Fail(404, 'Not found.');
  }
}

export default {
  async fetch(req, env, ctx) {
    try { return await handle(req, env, ctx); } catch (e) {
      if (e instanceof Fail) return json({ error: e.message, code: e.code }, e.status);
      console.error('Unexpected', e.message);
      return json({ error: 'Something went wrong. Call or WhatsApp us to book.' }, 500);
    }
  },
  async scheduled(_event, env, ctx) { ctx.waitUntil(flush(env).then(() => tidy(env))); },
};
