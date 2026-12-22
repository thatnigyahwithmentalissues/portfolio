import { Fail, hexId, random, sha, unb64 } from './util.js';
const DAY = 864e5;
let keys = { until: 0, list: [] };

async function googleKey(kid, now) {
  if (keys.until < now || !keys.list.some((k) => k.kid === kid)) {
    if (keys.at && now - keys.at < 60000 && keys.until > now) return undefined; // unknown key ids cannot force constant refetching
    const r = await fetch('https://www.googleapis.com/oauth2/v3/certs');
    if (!r.ok) throw new Fail(503, 'Google login is not responding. Book as a guest or try again.');
    keys = { at: now, until: now + 3600e3, list: (await r.json()).keys };
  }
  return keys.list.find((k) => k.kid === kid);
}

export async function verifyGoogle(env, credential, now = Date.now()) {
  const bad = new Fail(401, 'Google could not confirm this login. Try again.');
  if (!env.GOOGLE_CLIENT_ID) throw new Fail(503, 'Google login is not set up yet. Book as a guest.');
  let head, body, sig, parts;
  try {
    parts = String(credential).split('.');
    if (parts.length !== 3) throw 0;
    [head, body] = parts.slice(0, 2).map((p) => JSON.parse(new TextDecoder().decode(unb64(p))));
    sig = unb64(parts[2]);
  } catch { throw bad; }
  if (head.alg !== 'RS256') throw bad;
  const jwk = await googleKey(head.kid, now);
  if (!jwk) throw bad;
  const k = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', k, sig, new TextEncoder().encode(`${parts[0]}.${parts[1]}`)))) throw bad;
  if (body.aud !== env.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(body.iss) || !(body.exp * 1000 > now) || !body.sub) throw bad;
  return { sub: body.sub, name: String(body.given_name || body.name || 'Customer').slice(0, 60) };
}

export async function login(env, credential, now = Date.now()) {
  const g = await verifyGoogle(env, credential, now);
  await env.DB.prepare('INSERT INTO users (id, sub, name, created) VALUES (?,?,?,?) ON CONFLICT(sub) DO UPDATE SET name = excluded.name').bind(hexId(), g.sub, g.name, now).run();
  const user = await env.DB.prepare('SELECT id, name FROM users WHERE sub = ?').bind(g.sub).first();
  const token = random(32);
  await env.DB.prepare('INSERT INTO sessions (hash, user_id, expires) VALUES (?,?,?)').bind(await sha(token), user.id, now + 30 * DAY).run();
  return { user, cookie: cookie(token, 30 * 86400) };
}
export const cookie = (v, age) => `__Host-velora=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const read = (req) => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-velora=([\w-]+)/)?.[1];

export async function currentUser(env, req, now = Date.now()) {
  const t = read(req);
  if (!t) return null;
  return env.DB.prepare('SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?').bind(await sha(t), now).first();
}
export async function logout(env, req) {
  const t = read(req);
  if (t) await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(await sha(t)).run();
}
/** Upcoming bookings stay valid, but nothing stays linked to the account and past contact details are wiped. */
export async function deleteAccount(env, user, now = Date.now()) {
  await env.DB.batch([
    env.DB.prepare("UPDATE bookings SET name = 'Deleted', phone = '' WHERE user_id = ? AND (ends_at <= ? OR status <> 'booked')").bind(user.id, now),
    env.DB.prepare('UPDATE bookings SET user_id = NULL WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ]);
}
