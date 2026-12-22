import test from 'node:test';
import assert from 'node:assert/strict';
import { currentUser, login, logout } from '../worker/auth.js';
import { NOW, count, makeEnv } from './helpers.js';
const alg = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const good = await crypto.subtle.generateKey(alg, true, ['sign', 'verify']), other = await crypto.subtle.generateKey(alg, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', good.publicKey)), kid: 'k1' };
const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
async function token(claims = {}, pair = good, head = {}) {
  const body = `${part({ alg: 'RS256', kid: 'k1', ...head })}.${part({ iss: 'https://accounts.google.com', aud: 'client-1', sub: 'g1', given_name: 'Asha', exp: NOW / 1000 + 600, ...claims })}`;
  return `${body}.${Buffer.from(await crypto.subtle.sign(alg.name, pair.privateKey, Buffer.from(body))).toString('base64url')}`;
}
test('Google login', async (t) => {
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  globalThis.fetch = async () => new Response(JSON.stringify({ keys: [jwk] }));
  const env = makeEnv(), a = await login(env, await token(), NOW);
  await login(env, await token(), NOW);
  assert.equal(await count(env, 'users'), 1, 'sign in and log in reach the same account');
  const req = new Request('https://v.test', { headers: { cookie: a.cookie.split(';')[0] } });
  assert.equal((await currentUser(env, req, NOW)).name, 'Asha');
  assert.equal(await currentUser(env, req, NOW + 31 * 864e5), null);
  assert.match(a.cookie, /HttpOnly; Secure; SameSite=Lax/);
  await logout(env, req); assert.equal(await currentUser(env, req, NOW), null);
  const bad = { forged: await token({}, other), expired: await token({ exp: NOW / 1000 - 1 }), audience: await token({ aud: 'someone-else' }), issuer: await token({ iss: 'https://evil.test' }), none: await token({}, good, { alg: 'none' }), junk: 'a.b.c' };
  for (const [k, v] of Object.entries(bad)) await assert.rejects(login(env, v, NOW), (e) => e.status === 401, k);
});
