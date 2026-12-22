import { clock, niceDate, rupees } from '../lib/schedule.js';
import { openLogin, show } from './account.js';
import { get, LIVE, post } from './api.js';
import { $, base, h, visitUrl } from './dom.js';
const box = $('#profile');
function card(v, past) {
  const again = `${base}?services=${v.items.map((s) => s.id).join(',')}&staff=${v.staff}#prices`;
  return h('li', {}, h('div', { class: 'visit-card' }, h('h3', {}, v.items.map((s) => s.name).join(', ')), h('p', {}, `${niceDate(v.date)} ${v.date.slice(0, 4)}, ${clock(v.start)}`), h('p', { class: 'soft' }, `With ${v.barber}${v.example ? '. Example visit' : ''}`), h('a', { class: 'btn', href: past ? again : visitUrl(v) }, past ? 'Book again' : 'Change or cancel')), h('p', { class: 'amount' }, h('span', { class: 'sr' }, 'Amount '), rupees(v.price)));
}
const section = (title, list, past, empty) => h('section', { style: 'display:grid;gap:14px' }, h('h3', {}, title), list.length ? h('ul', { class: 'visits' }, list.map((v) => card(v, past))) : h('p', {}, empty));
function out() {
  show(null);
  box.replaceChildren(h('p', {}, 'Log in to see what you had done, who did it and what you paid.'), h('div', { class: 'row' }, h('button', { class: 'btn main', type: 'button', onclick: () => openLogin('back') }, 'Log in'), h('button', { class: 'btn', type: 'button', onclick: () => openLogin('new') }, 'Sign in'), h('a', { class: 'btn', href: `${base}#prices` }, 'Book as guest')));
}
async function draw() {
  try {
    const { user } = await get('/me');
    if (!user) return out();
    const r = await get('/history'), err = h('p', { class: 'error', role: 'alert' });
    const run = (path) => async () => { try { await post(path); out(); } catch (e) { err.textContent = e.message; } };
    const tools = h('div', { class: 'row' });
    const normal = () => tools.replaceChildren(h('button', { class: 'btn', type: 'button', onclick: run('/logout') }, 'Log out'), h('button', { class: 'text-btn', type: 'button', onclick: () => tools.replaceChildren(h('p', { style: 'width:100%' }, 'Delete your account and visit history? Upcoming visits stay booked. This cannot be undone.'), h('button', { class: 'btn main', type: 'button', onclick: run('/me/delete') }, 'Delete account'), h('button', { class: 'btn', type: 'button', onclick: normal }, 'Keep account')) }, 'Delete account'));
    normal();
    box.replaceChildren(h('div', { class: 'me' }, h('span', { class: 'face', 'aria-hidden': 'true' }, [...user.name][0].toUpperCase()), h('div', {}, h('h2', {}, user.name), h('p', { class: 'soft' }, LIVE ? 'Logged in with Google' : 'Sample account'))), tools, err, h('h2', { id: 'visits', style: 'margin-top:14px' }, 'Your visits'), section('Coming up', r.upcoming, false, 'Nothing booked.'), section('Past visits', r.past, true, 'Your visits will show here after your first one.'));
  } catch (e) { box.replaceChildren(h('p', { class: 'error', role: 'alert' }, e.message), h('button', { class: 'btn', type: 'button', style: 'justify-self:start', onclick: draw }, 'Try again')); }
}
document.addEventListener('velora:user', draw);
draw();
