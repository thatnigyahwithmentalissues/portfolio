// Day and time choices, shared by the booking form and the change-visit page.
import { salon } from '../data/salon.js';
import { addDays, clock, local, weekday } from '../lib/schedule.js';
import { h } from './dom.js';
const fmt = (date, o) => new Intl.DateTimeFormat('en-IN', { ...o, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
export function days(box, pick, isOff = () => false) {
  const today = local(Date.now()).date;
  const old = box.querySelector('input:checked')?.value;
  const list = Array.from({ length: salon.bookingDays }, (_, i) => addDays(today, i)).map((date) => ({ date, off: !salon.hours[weekday(date)].length || isOff(weekday(date)) }));
  const chosen = list.find((d) => d.date === old && !d.off)?.date || list.find((d) => !d.off)?.date;
  const left = box.scrollLeft;
  box.replaceChildren(...list.map(({ date, off }, i) => h('label', { class: 'pick' },
    h('input', { type: 'radio', name: 'date', value: date, disabled: off, checked: date === chosen, onchange: pick }),
    h('span', {}, h('small', {}, i === 0 ? 'Today' : fmt(date, { weekday: 'short' })), h('b', {}, fmt(date, { day: 'numeric' })), h('small', {}, off ? 'Off' : fmt(date, { month: 'short' }))))));
  box.scrollLeft = left;
  return chosen;
}
export function times(box, list, pick) {
  if (!list.length) return box.replaceChildren(h('p', {}, 'No free times that day. Try another day or barber.'));
  const parts = [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1440]];
  box.replaceChildren(...parts.flatMap(([name, a, b]) => {
    const now = list.filter((t) => t.start >= a && t.start < b);
    return now.length ? [h('p', { class: 'part' }, name), h('div', { class: 'times' }, now.map((t) => h('label', { class: 'pick' }, h('input', { type: 'radio', name: 'start', value: t.start, onchange: pick }), h('span', {}, clock(t.start)))))] : [];
  }));
}
export const previewList = (list) => list && h('div', {}, h('h3', { style: 'margin-bottom:4px' }, 'What the salon gets'), h('p', { style: 'margin-bottom:12px' }, 'Demo preview. Nothing was sent.'), h('ul', { class: 'preview' }, list.map((m) => h('li', {}, h('b', {}, m.title), m.text))));
