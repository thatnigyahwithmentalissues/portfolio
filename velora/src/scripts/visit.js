import { staff } from '../data/salon.js';
import { clock, niceDate, rupees } from '../lib/schedule.js';
import { get, post } from './api.js';
import { $, h } from './dom.js';
import * as picker from './picker.js';
const box = $('#visit-body'), q = new URLSearchParams(location.search), key = { id: q.get('id') || '', code: q.get('t') || '' }, isStaff = q.get('staff') === '1';
const problem = (e) => box.replaceChildren(h('p', { class: 'error', role: 'alert' }, e.message));

function draw(v, preview, note) {
  const err = h('p', { class: 'error', role: 'alert' }), tools = h('div', { style: 'display:grid;gap:18px' });
  const cancelled = v.status === 'cancelled', started = Date.now() >= v.endsAt - (v.end - v.start) * 60000;
  const act = async (fn) => { err.textContent = ''; try { await fn(); } catch (e) { err.textContent = e.message; } };
  if (isStaff) {
    if (started && !cancelled) {
      const input = h('input', { id: 'amount', inputmode: 'numeric', value: v.price });
      const save = (d) => act(async () => draw((await post('/staff', { ...key, ...d })).visit, null, 'Saved.'));
      tools.append(h('div', { class: 'field', style: 'max-width:280px' }, h('label', { for: 'amount' }, 'Final amount in rupees'), input), h('div', { class: 'row' }, h('button', { class: 'btn main', type: 'button', onclick: () => save({ price: /^\d+$/.test(input.value.trim()) ? +input.value : NaN }) }, 'Save amount'), h('button', { class: 'btn line', type: 'button', onclick: () => save({ noShow: true }) }, 'Customer did not come')));
    } else if (!cancelled) tools.append(h('p', {}, 'After the visit starts, you can correct the amount or mark a no-show here.'));
  } else if (!cancelled && !started) {
    const main = h('div', { class: 'row' }, h('button', { class: 'btn main', type: 'button', onclick: () => { tools.replaceChildren(editor()); } }, 'Change time'), h('button', { class: 'btn line', type: 'button', onclick: () => {
      tools.replaceChildren(h('p', {}, h('b', {}, 'Cancel this visit?')), h('div', { class: 'row' }, h('button', { class: 'btn main', type: 'button', onclick: () => act(async () => { const r = await post('/visit/cancel', key); draw(r.visit, r.preview, 'The salon has been told.'); }) }, 'Yes, cancel it'), h('button', { class: 'btn line', type: 'button', onclick: () => tools.replaceChildren(main) }, 'Keep it')));
    } }, 'Cancel visit'));
    tools.append(main);
  }
  function editor() {
    const ids = v.items.map((s) => s.id), people = staff.filter((p) => ids.every((i) => p.does.includes(i)));
    const days = h('div', { class: 'picks days' }), times = h('div', { 'aria-live': 'polite' }), form = h('form', { style: 'display:grid;gap:22px' });
    const val = (n) => form.querySelector(`[name=${n}]:checked`)?.value;
    let n = 0;
    const load = async () => {
      const turn = ++n, who = people.find((p) => p.id === val('staff'));
      const date = picker.days(days, load, (d) => who.off.includes(d));
      try { const r = await get('/visit/times', { ...key, staff: who.id, date }); if (turn === n) picker.times(times, r.times, () => { err.textContent = ''; }); } catch (e) { if (turn === n) times.replaceChildren(h('p', { class: 'error' }, e.message)); }
    };
    form.append(h('div', { class: 'picks', role: 'group', 'aria-label': 'Barber' }, people.map((p) => h('label', { class: 'pick' }, h('input', { type: 'radio', name: 'staff', value: p.id, checked: p.id === v.staff, onchange: load }), h('span', {}, p.name)))), days, times, h('div', { class: 'row' }, h('button', { class: 'btn main' }, 'Save new time'), h('button', { class: 'btn line', type: 'button', onclick: () => draw(v) }, 'Keep current time')));
    form.addEventListener('submit', (e) => { e.preventDefault(); if (!val('start')) { err.textContent = 'Choose a new time.'; return; } act(async () => { const r = await post('/visit/change', { ...key, staff: val('staff'), date: val('date'), start: +val('start') }); draw(r.visit, r.preview, 'Your visit has moved. The salon has been told.'); }); });
    load();
    return form;
  }
  const state = cancelled ? 'Cancelled' : v.status === 'noshow' ? 'Marked as did not come' : '';
  box.replaceChildren(h('div', { class: cancelled ? 'sum' : 'done', style: 'display:grid;gap:18px' }, note && h('p', { role: 'status' }, h('b', {}, note)), state && h('h2', {}, state),
    h('p', { style: 'font-size:1.35rem' }, h('b', {}, v.items.map((s) => s.name).join(', ')), h('br'), `${niceDate(v.date)}, ${clock(v.start)} with ${v.barber}`, isStaff && h('br'), isStaff && `Customer: ${v.name}`),
    !cancelled && h('p', {}, h('b', { class: 'total' }, rupees(v.price)), h('br'), 'Paid at the salon after the visit.'), tools, err, picker.previewList(preview)));
}
get(isStaff ? '/staff' : '/visit', key).then((r) => draw(r.visit)).catch(problem);
