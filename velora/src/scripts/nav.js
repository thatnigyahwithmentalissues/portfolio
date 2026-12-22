import { $, $$ } from './dom.js';
const menu = $('.menu'), burger = $('.burger');
burger.addEventListener('click', () => { menu.showModal(); document.body.style.overflow = 'hidden'; });
menu.addEventListener('close', () => { document.body.style.overflow = ''; });
$('.close', menu).addEventListener('click', () => menu.close());
$$('a', menu).forEach((a) => a.addEventListener('click', () => menu.close()));
matchMedia('(min-width: 860px)').addEventListener('change', () => menu.open && menu.close());
$$('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
const links = $$('.nav [data-section]');
if ($('#prices')) {
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    const a = links.find((l) => l.dataset.section === e.target.id);
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((l) => io.observe($(`#${l.dataset.section}`)));
}
