import { get, LIVE, post } from './api.js';
import { $, $$ } from './dom.js';
const box = $('#login'), error = $('#login-error');
let ready;
export const me = get('/me').then((r) => r.user).catch(() => null);
export function show(user) {
  const out = $('#ways-out'), inn = $('#ways-in');
  if (out) { out.hidden = !!user; inn.hidden = !user; }
  $$('[data-profile]').forEach((e) => { e.textContent = user ? 'Your profile' : 'Log in'; });
  $$('[data-user-name]').forEach((e) => { e.textContent = user?.name || ''; });
}
async function finish(credential) {
  error.textContent = '';
  try { const { user } = await post('/login', { credential }); box.close(); show(user); document.dispatchEvent(new CustomEvent('velora:user', { detail: user })); } catch (e) { error.textContent = e.message; }
}
async function google() {
  const { googleClientId } = await get('/config');
  if (!googleClientId) { if (LIVE) throw new Error('Google login is not set up yet. You can book as a guest.'); return; }
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => no(new Error('Google login did not load. Check your connection, or book as a guest.')); document.head.append(s); });
  window.google.accounts.id.initialize({ client_id: googleClientId, callback: (r) => finish(r.credential) });
}
export async function openLogin(kind) {
  const fresh = kind === 'new';
  $('#login-title').textContent = fresh ? 'Sign in' : 'Log in';
  $('#login-text').textContent = LIVE
    ? (fresh ? 'Use your Google account. We only get your name and an account number from Google, never your password.' : 'Use the same Google account as last time.')
    : 'On a real salon website, this is where customers continue with Google. In this demo, try it with a sample account that has two example visits.';
  error.textContent = '';
  box.showModal();
  try {
    await (ready ||= google());
    if (window.google?.accounts) { const g = $('#google-button'); g.replaceChildren(); window.google.accounts.id.renderButton(g, { theme: 'outline', size: 'large', shape: 'pill', text: fresh ? 'signup_with' : 'signin_with', width: 300 }); }
  } catch (e) { ready = null; error.textContent = e.message; }
}
$$('[data-login]').forEach((b) => b.addEventListener('click', () => openLogin(b.dataset.login)));
$('#sample-login')?.addEventListener('click', () => finish());
me.then(show);
