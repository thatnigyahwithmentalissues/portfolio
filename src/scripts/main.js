// Small progressive enhancements. The page works without any of this.
import { describeToday } from '../lib/hours.js';

// Lets :active fire on iOS so buttons visibly press in on touch
document.addEventListener('touchstart', () => {}, { passive: true });

/* Header border on scroll */
const header = document.querySelector('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* Mobile menu */
const toggle = document.querySelector('[data-menu-toggle]');
const menu = document.querySelector('[data-menu]');
const label = document.querySelector('[data-menu-label]');
const waFloat = document.querySelector('[data-wa-float]');

function setMenu(open, { focusToggle = false } = {}) {
  if (!toggle || !menu) return;
  toggle.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
  if (label) label.textContent = open ? 'Close menu' : 'Open menu';
  document.documentElement.classList.toggle('menu-open', open);
  updateFloat();
  if (open) menu.querySelector('a')?.focus();
  else if (focusToggle) toggle.focus();
}
toggle?.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
menu?.querySelectorAll('[data-menu-link]').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') setMenu(false, { focusToggle: true });
});
document.addEventListener('click', (e) => {
  if (toggle?.getAttribute('aria-expanded') === 'true' && !header.contains(e.target)) setMenu(false);
});
window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => e.matches && setMenu(false));

/* Today's hours in India time */
const hoursEl = document.querySelector('[data-hours]');
if (hoursEl) {
  const hours = JSON.parse(hoursEl.dataset.hours);
  const tz = hoursEl.dataset.tz;
  const render = () => {
    const { open, status, detail } = describeToday(hours, tz);
    hoursEl.classList.toggle('is-open', open);
    hoursEl.querySelector('[data-hours-status]').textContent = status;
    hoursEl.querySelector('[data-hours-detail]').textContent = `${detail} · India time`;
  };
  render();
  setInterval(render, 60 * 1000);
}

/* Reveal on scroll */
const reveals = document.querySelectorAll('.reveal');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!('IntersectionObserver' in window) || reduce) {
  reveals.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  reveals.forEach((el) => io.observe(el));
}

/*
  Floating WhatsApp button (mobile only). It never covers content:
  it hides over the hero, the enquiry form and the footer, and whenever text,
  images or controls sit underneath it. It reappears over empty space.
*/
const avoid = new Set();
let pastHero = false;
const CONTENT = 'p, h1, h2, h3, li, dt, dd, img, svg, a, button, input, select, label, summary, address, figure, .media';
function coversContent() {
  const r = waFloat.getBoundingClientRect();
  if (!r.width) return false;
  const pad = 6;
  const points = [
    [r.left - pad, r.top - pad], [r.right + pad, r.top - pad],
    [r.left - pad, r.bottom + pad], [r.right + pad, r.bottom + pad],
    [r.left + r.width / 2, r.top + r.height / 2],
  ];
  return points.some(([x, y]) =>
    document.elementsFromPoint(x, y).some((el) => el !== waFloat && !waFloat.contains(el) && el.matches(CONTENT)),
  );
}
function updateFloat() {
  if (!waFloat) return;
  const menuOpen = document.documentElement.classList.contains('menu-open');
  const hide = !pastHero || avoid.size > 0 || menuOpen || coversContent();
  waFloat.classList.toggle('is-hidden', hide);
  waFloat.classList.add('is-ready');
}
if (waFloat && 'IntersectionObserver' in window) {
  const hero = document.querySelector('#top');
  const zones = document.querySelectorAll('#enquiry, .site-footer');
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; updateFloat(); }).observe(hero);
  const zio = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? avoid.add(e.target) : avoid.delete(e.target)));
    updateFloat();
  });
  zones.forEach((z) => zio.observe(z));
  let ticking = false;
  const onMove = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; updateFloat(); });
  };
  window.addEventListener('scroll', onMove, { passive: true });
  window.addEventListener('resize', onMove, { passive: true });
} else if (waFloat) {
  waFloat.classList.add('is-ready');
}

/* Plan buttons remember which plan was chosen, for the WhatsApp message */
let chosenPlan = '';
document.querySelectorAll('[data-plan]').forEach((a) => a.addEventListener('click', () => { chosenPlan = a.dataset.plan; }));

/* Enquiry form opens WhatsApp with the details filled in */
const form = document.querySelector('[data-enquiry]');
if (form) {
  const fields = {
    name: form.querySelector('#f-name'),
    phone: form.querySelector('#f-phone'),
    goal: form.querySelector('#f-goal'),
  };
  const digits = (v) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  const checks = {
    name: () => fields.name.value.trim().length > 1,
    phone: () => /^[6-9]\d{9}$/.test(digits(fields.phone.value)),
    goal: () => fields.goal.value !== '',
  };
  const showError = (key, bad) => {
    const input = fields[key];
    input.setAttribute('aria-invalid', String(bad));
    form.querySelector(`[data-error-for="${input.id}"]`).hidden = !bad;
  };
  Object.keys(fields).forEach((key) => {
    const evt = key === 'goal' ? 'change' : 'blur';
    fields[key].addEventListener(evt, () => showError(key, !checks[key]()));
    fields[key].addEventListener('input', () => {
      if (fields[key].getAttribute('aria-invalid') === 'true') showError(key, !checks[key]());
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstBad = null;
    for (const key of Object.keys(fields)) {
      const bad = !checks[key]();
      showError(key, bad);
      if (bad && !firstBad) firstBad = fields[key];
    }
    if (firstBad) { firstBad.focus(); return; }

    const time = form.querySelector('input[name="time"]:checked')?.value || 'Not sure yet';
    const lines = [
      `Hi ${form.dataset.gym}, I'd like to book a visit.`,
      '',
      `Name: ${fields.name.value.trim()}`,
      `Phone: ${digits(fields.phone.value)}`,
      `Goal: ${fields.goal.value}`,
      `Preferred time: ${time}`,
    ];
    if (chosenPlan) lines.push(`Interested in: ${chosenPlan} plan`);
    const url = `https://wa.me/${form.dataset.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    else window.location.href = url; // pop-up blocked: open in the same tab
  });
}
