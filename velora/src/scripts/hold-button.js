const TIME = 1400;
/** The confirmation can appear under a finger that is still down. Ignore the tap that lifting it would cause. */
function ignoreRelease() {
  const block = (e) => { e.preventDefault(); e.stopPropagation(); };
  const ends = ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'keyup'];
  const end = () => { ends.forEach((n) => document.removeEventListener(n, end, true)); setTimeout(() => document.removeEventListener('click', block, true), 350); };
  document.addEventListener('click', block, true);
  document.addEventListener('pointerdown', () => document.removeEventListener('click', block, true), { once: true, capture: true }); // a new press is always real
  ends.forEach((n) => document.addEventListener(n, end, true));
}
/**
 * Hold to confirm. ready() runs first and may refuse; done() runs once after a full hold and returns a promise.
 * The button says "Booked" only if that promise succeeds.
 */
export function holdButton(btn, { ready, done, say, tap }) {
  const label = btn.querySelector('span'), liquid = btn.querySelector('svg');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let p = 0, down = false, busy = false, moving = false, last = 0, handled = 0;
  const draw = (t) => { liquid.style.transform = `translate(${calm.matches ? 0 : -((t / 7) % (btn.offsetWidth / 2))}px, ${74 - p * 90}px)`; };
  function frame(t) {
    const dt = Math.min(64, t - last); last = t;
    if (!busy) p = Math.max(0, Math.min(1, p + (down ? dt / TIME : -dt / 320)));
    draw(t);
    if (p >= 1 && down) { down = false; ignoreRelease(); send(); }
    if (down || busy || p > 0) requestAnimationFrame(frame); else moving = false;
  }
  const move = () => { if (!moving) { moving = true; last = performance.now(); requestAnimationFrame(frame); } };
  async function send() {
    if (busy) return;
    busy = true; p = 1; btn.setAttribute('aria-disabled', 'true'); label.textContent = 'Booking'; say(''); move();
    try { await done(); label.textContent = 'Booked'; } catch (e) { say(e.message); label.textContent = 'Hold to book'; }
    busy = false; btn.removeAttribute('aria-disabled');
  }
  function start() {
    handled = performance.now();
    if (busy || down || !ready()) return;
    down = true; label.textContent = 'Keep holding'; say(''); navigator.vibrate?.(12); move();
  }
  function stop() {
    handled = performance.now();
    if (!down) return;
    down = false; label.textContent = 'Hold to book'; say('Not booked. Hold until the button is full.');
  }
  btn.addEventListener('pointerdown', (e) => { if (e.isPrimary && e.button === 0) start(); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) btn.addEventListener(n, stop);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } });
  btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stop(); } });
  document.addEventListener('visibilitychange', () => document.hidden && stop());
  // Screen readers send a click with no press before it: offer the tap version.
  btn.addEventListener('click', (e) => { if (e.detail === 0 && performance.now() - handled > 600) tap(); });
  return { send, reset() { label.textContent = 'Hold to book'; say(''); } };
}
