// Opening-hours helpers, shared by the build (static text) and the browser (live status in India time).

export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function formatTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatRanges(ranges = []) {
  if (!ranges.length) return 'Closed';
  return ranges
    .map(([a, b]) => {
      const [fa, fb] = [formatTime(a), formatTime(b)];
      const sa = fa.slice(-2);
      // "5:30–11:00 am" when both ends share am/pm, otherwise "11:00 am–1:00 pm"
      return sa === fb.slice(-2) ? `${fa.slice(0, -3)}–${fb}` : `${fa}–${fb}`;
    })
    .join(', ');
}

/** Current weekday (0 = Sunday) and minutes since midnight in the given time zone. */
export function nowIn(timeZone, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

/** Returns { open, status, detail } describing today's hours. */
export function describeToday(hours, timeZone, date = new Date()) {
  const { day, minutes } = nowIn(timeZone, date);
  const today = hours[day] || [];
  const detail = `Today: ${formatRanges(today)}`;

  for (const [a, b] of today) {
    if (minutes >= toMinutes(a) && minutes < toMinutes(b)) {
      return { open: true, status: `Open now, until ${formatTime(b)}`, detail };
    }
  }
  const next = today.find(([a]) => toMinutes(a) > minutes);
  if (next) {
    const started = today.some(([, b]) => toMinutes(b) <= minutes);
    return { open: false, status: `${started ? 'Closed now, reopens' : 'Opens today'} at ${formatTime(next[0])}`, detail };
  }
  // Find the next day with hours
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    const r = hours[d];
    if (r && r.length) {
      const name = i === 1 ? 'tomorrow' : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d];
      return { open: false, status: `Closed for today, opens ${name} at ${formatTime(r[0][0])}`, detail };
    }
  }
  return { open: false, status: 'Closed', detail };
}
