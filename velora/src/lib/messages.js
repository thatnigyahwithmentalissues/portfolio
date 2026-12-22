// Exact words used in WhatsApp messages and calendar entries. The demo preview shows these same words.
import { salon } from '../data/salon.js';
import { at, clock, niceDate, person, rupees } from './schedule.js';

const HEAD = { new: 'New booking', changed: 'Booking changed', cancelled: 'Booking cancelled' };
export const list = (b) => b.items.map((s) => s.name).join(', ');
export const when = (b) => `${niceDate(b.date)}, ${clock(b.start)}`;

/** Order matters: these fill {{1}} to {{6}} in the approved WhatsApp templates. */
export const params = (b) => [list(b), person(b.staff).name, when(b), b.name, `+${b.phone}`, rupees(b.price)];

export function whatsappText(kind, b) {
  const [what, who, time, name, phone, amount] = params(b);
  return `${HEAD[kind]} at ${salon.name}\nService: ${what}\nBarber: ${who}\nTime: ${time}\nCustomer: ${name}, ${phone}\nAmount: ${amount}, paid at the salon`;
}

export function calendarEvent(b) {
  return {
    summary: `${list(b)}: ${b.name}`,
    description: `Barber: ${person(b.staff).name}\nCustomer: ${b.name}, +${b.phone}\nAmount: ${rupees(b.price)}, paid at the salon`,
    location: salon.address.join(', '),
    start: { dateTime: new Date(at(b.date, b.start)).toISOString(), timeZone: 'Asia/Kolkata' },
    end: { dateTime: new Date(at(b.date, b.end)).toISOString(), timeZone: 'Asia/Kolkata' },
  };
}

/** Calendar file for the customer's own phone. */
export function ics(b) {
  const t = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const esc = (s) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//velora//booking//EN', 'BEGIN:VEVENT', `UID:${b.id}@velora`, `DTSTAMP:${t(Date.now())}`,
    `DTSTART:${t(at(b.date, b.start))}`, `DTEND:${t(at(b.date, b.end))}`, `SUMMARY:${esc(`${salon.name}: ${list(b)}`)}`, `LOCATION:${esc(salon.address.join(', '))}`,
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
