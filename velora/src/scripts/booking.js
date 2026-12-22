import { salon } from '../data/salon.js';
import { basket, cleanName, cleanPhone, clock, duration, local, niceDate, person, rupees, whoCan } from '../lib/schedule.js';
import { ics } from '../lib/messages.js';
import { me, openLogin } from './account.js';
import { get, post } from './api.js';
import { $, $$, h, visitUrl } from './dom.js';
import { holdButton } from './hold-button.js';
import * as picker from './picker.js';

const form = $('#book-form'), dayBox = $('#days'), timeBox = $('#times');
const ids = () => $$('[name=service]:checked', form).map((i) => i.value);
const val = (n) => $(`[name=${n}]:checked`, form)?.value;
const error = (n, text = '') => { $(`[data-error=${n}]`).textContent = text; const i = $(`#${n}`); if (i) text ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); };
const say = (t) => { $('#hold-msg').textContent = t; };
let load = 0, requestId = crypto.randomUUID(), human = '';

function summary() {
  const b = basket(ids()), start = val('start'), rows = [];
  if (b) rows.push(['Service', b.items.map((s) => s.name).join(', ')], ['Takes', duration(b.mins)]);
  else rows.push(['Service', 'Not chosen yet']);
  rows.push(['Barber', val('staff') === 'any' ? 'Anyone free' : person(val('staff')).name], ['Time', start ? `${niceDate(val('date'))}, ${clock(+start)}` : 'Not chosen yet']);
  $('#summary').replaceChildren(...rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
  $('#total').textContent = rupees(b?.price || 0);
}
function staffChoices() {
  const can = whoCan(ids()).map((p) => p.id);
  let moved = '';
  $$('[name=staff]', form).forEach((i) => {
    if (i.value === 'any') return;
    i.disabled = !can.includes(i.value);
    if (i.disabled && i.checked) { moved = `${person(i.value).name} doesn't do this, so we switched to anyone free.`; $('[name=staff][value=any]', form).checked = true; }
  });
  $('#staff-note').textContent = ids().length && !can.length ? 'No one barber does all of these. Book them as separate visits.' : moved;
}
async function refresh() {
  const n = ++load, keep = val('start');
  const who = val('staff');
  const date = picker.days(dayBox, refresh, (d) => who !== 'any' && person(who).off.includes(d));
  summary();
  if (!basket(ids())) { timeBox.replaceChildren(h('p', { class: 'soft' }, 'Choose a service to see free times.')); return summary(); }
  if (!whoCan(ids()).length) { timeBox.replaceChildren(); return summary(); }
  timeBox.setAttribute('aria-busy', 'true');
  try {
    const { times } = await get('/times', { services: ids().join(','), staff: who, date });
    if (n !== load) return;
    picker.times(timeBox, times, () => { error('time'); summary(); });
    const same = $(`[name=start][value="${keep}"]`, form);
    if (same) same.checked = true;
  } catch (e) {
    if (n !== load) return;
    timeBox.replaceChildren(h('p', { class: 'error' }, e.message), h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn', type: 'button', onclick: refresh }, 'Try again'), h('a', { class: 'btn', href: salon.phoneHref }, 'Call us'), h('a', { class: 'btn', href: `https://wa.me/${salon.whatsapp}` }, 'WhatsApp us')));
  }
  timeBox.removeAttribute('aria-busy');
  summary();
}
function ready() {
  error('service', ids().length ? '' : 'Choose at least one service.');
  error('time', val('start') ? '' : 'Choose a time.');
  error('name', cleanName(form.name.value) ? '' : 'Enter your name.');
  error('phone', cleanPhone(form.phone.value) ? '' : 'Enter a 10-digit mobile number.');
  const first = !ids().length ? $('[name=service]', form) : !val('start') ? $('#times input') || $('#times') : $('[aria-invalid=true]', form);
  if (!first) return true;
  say('Something is missing. Check the marked part of the form.');
  first.focus({ preventScroll: true }); first.closest('fieldset, .field').scrollIntoView({ block: 'center' });
  return false;
}
async function book() {
  try {
    const r = await post('/book', { requestId, name: form.name.value, phone: form.phone.value, services: ids(), staff: val('staff'), date: val('date'), start: +val('start'), turnstile: human });
    requestId = crypto.randomUUID();
    confirmed(r);
  } catch (e) {
    window.turnstile?.reset?.(); human = '';
    if (['name', 'phone'].includes(e.code)) error(e.code, e.message);
    if (e.code === 'taken') { $('[name=start]:checked', form).checked = false; await refresh(); }
    throw e;
  }
}
async function confirmed({ visit: v, preview }) {
  const box = $('#confirmed'), user = await get('/me').then((r) => r.user).catch(() => null);
  const file = URL.createObjectURL(new Blob([ics(v)], { type: 'text/calendar' }));
  const title = h('h2', { tabindex: '-1' }, 'Booked. See you then.');
  box.replaceChildren(h('div', { class: 'done' }, title,
    h('p', { style: 'font-size:1.3rem' }, `${v.items.map((s) => s.name).join(', ')} with ${v.barber}`, h('br'), `${niceDate(v.date)}, ${clock(v.start)}`),
    h('p', {}, h('b', { class: 'total' }, rupees(v.price)), h('br'), 'Pay at the salon after your visit.'),
    h('div', { class: 'row' }, h('a', { class: 'btn main', href: visitUrl(v) }, 'View, change or cancel'), h('a', { class: 'btn', href: file, download: 'visit.ics' }, 'Add to my calendar'), h('a', { class: 'btn', href: salon.mapsUrl, target: '_blank', rel: 'noopener' }, 'Directions')),
    !user && h('p', {}, 'Booked as a guest? Save the View, change or cancel link. It is the only way back to this visit online.'),
    picker.previewList(preview),
    h('button', { class: 'text-btn', type: 'button', style: 'justify-self:start', onclick: () => { box.hidden = true; $('#booking').hidden = false; hold.reset(); $$('[name=service]', form).forEach((i) => { i.checked = false; }); staffChoices(); refresh(); $('#prices').scrollIntoView(); } }, 'Book another visit')));
  $('#booking').hidden = true; box.hidden = false;
  $('#prices').scrollIntoView(); title.focus({ preventScroll: true });
  board();
}
const confirmBox = $('#confirm');
function tap() {
  if (!ready()) return;
  $('#confirm-text').textContent = `${basket(ids()).items.map((s) => s.name).join(', ')} on ${niceDate(val('date'))}, ${clock(+val('start'))}. ${rupees(basket(ids()).price)}, paid at the salon.`;
  confirmBox.showModal();
}
const hold = holdButton($('#hold'), { ready, done: book, say, tap });
$('#tap-book').addEventListener('click', tap);
$('#confirm-yes').addEventListener('click', () => { confirmBox.close(); hold.send(); });
form.addEventListener('submit', (e) => { e.preventDefault(); tap(); });
form.addEventListener('change', (e) => {
  if (e.target.name === 'service') { error('service'); staffChoices(); refresh(); }
  if (e.target.name === 'staff') { $('#staff-note').textContent = ''; refresh(); }
});
for (const n of ['name', 'phone']) form[n].addEventListener('input', () => error(n));
function choose(staffId) {
  const i = $(`[name=staff][value=${staffId}]`, form);
  if (i.disabled) { $$('[name=service]', form).forEach((s) => { s.checked = false; }); staffChoices(); }
  i.checked = true; $('#confirmed').hidden = true; $('#booking').hidden = false; refresh();
  $('#prices').scrollIntoView();
}
$$('[data-book-staff]').forEach((b) => b.addEventListener('click', () => choose(b.dataset.bookStaff)));
async function board() {
  try {
    const { next } = await get('/next'), today = local(Date.now()).date;
    $$('[data-next]').forEach((e) => { const n = next[e.dataset.next]; e.textContent = n ? `${n.date === today ? 'Today' : 'Tomorrow'}, ${clock(n.start)}` : 'See more days'; });
  } catch { $$('[data-next]').forEach((e) => { e.textContent = 'See times'; }); }
}
// "Book again" from the history page
const again = new URLSearchParams(location.search);
for (const id of (again.get('services') || '').split(',')) { const i = $$('[name=service]', form).find((x) => x.value === id); if (i) i.checked = true; }
staffChoices();
const wanted = $$('[name=staff]', form).find((i) => i.value === again.get('staff') && !i.disabled);
if (wanted) wanted.checked = true;
if (again.has('login')) openLogin('back');
refresh(); board();
const fillName = (u) => { if (u && !form.name.value) form.name.value = u.name; };
me.then(fillName); document.addEventListener('velora:user', (e) => fillName(e.detail));
get('/config').then(({ turnstileKey }) => {
  if (!turnstileKey) return;
  window.onTurnstile = () => window.turnstile.render('#human-check', { sitekey: turnstileKey, callback: (t) => { human = t; }, 'expired-callback': () => { human = ''; } });
  document.head.append(h('script', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstile&render=explicit' }));
}).catch(() => {});
