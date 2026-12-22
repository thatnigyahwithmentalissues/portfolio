export class Fail extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }
const enc = new TextEncoder();
export const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const random = (n = 24) => b64(crypto.getRandomValues(new Uint8Array(n)));
export const hexId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s) => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const key = (env) => {
  if (!env.LINK_SECRET || env.LINK_SECRET.length < 32) throw new Error('LINK_SECRET is missing or too short');
  return crypto.subtle.importKey('raw', enc.encode(env.LINK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
};
/** Private link codes are signed, not stored. role is "guest" or "staff". */
export const sign = async (env, role, id) => b64(await crypto.subtle.sign('HMAC', await key(env), enc.encode(`${role}:${id}`)));
export async function verify(env, role, id, code) {
  try { return await crypto.subtle.verify('HMAC', await key(env), unb64(String(code)), enc.encode(`${role}:${id}`)); } catch (e) { if (/LINK_SECRET/.test(e.message)) throw e; return false; }
}
/** staff contacts, from the STAFF_CONTACTS secret: { owner: { phone, calendar }, imran: {...} } */
export const contacts = (env) => JSON.parse(env.STAFF_CONTACTS || '{}');
export const dry = (env) => env.DRY_RUN === '1';
