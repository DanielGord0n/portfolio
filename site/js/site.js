// The opening. The still picture is complete on its own; with WebGL and motion allowed, the wall moves.
import { wall } from './wall.js?v=8';
const root = document.body, hero = document.querySelector('.hero'), cv = hero.querySelector('canvas'), pause = hero.querySelector('.pause');
new IntersectionObserver(([e]) => root.classList.toggle('down', !e.isIntersecting), { rootMargin: '-90% 0px 0px' }).observe(hero);

const links = [...hero.querySelectorAll('[data-shape]')], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const start = async () => {
  if (navigator.connection?.saveData) return;
  let timer = 0, w;
  const stop = () => { clearTimeout(timer); timer = 0; pause.hidden = true; };
  const show = (name) => { w.show(name); links.forEach((a) => a.classList.toggle('now', a.dataset.shape === name)); };
  w = await wall(cv, { src: '/media/wall/shapes.png?v=8', still, onslow: () => { stop(); cv.remove(); links.forEach((a) => a.classList.remove('now')); } });
  requestAnimationFrame(() => requestAnimationFrame(() => cv.classList.add('on')));
  for (const a of links) for (const on of ['pointerenter', 'focus']) a.addEventListener(on, (e) => { if (e.pointerType !== 'touch') { stop(); show(a.dataset.shape); } });
  hero.querySelector('.five').addEventListener('pointerleave', () => { if (!timer) show('logo'); });
  if (still) return;
  if (matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); w.point((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });
    hero.addEventListener('pointerleave', () => w.leave());
  }
  // One pass through the five projects, then back to the logo.
  const run = [...links.map((a) => a.dataset.shape), 'logo']; let i = 0;
  const next = () => { show(run[i++]); if (i < run.length) timer = setTimeout(next, 3000); else stop(); };
  pause.hidden = false; pause.addEventListener('click', stop); timer = setTimeout(next, 2200);
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && timer) { stop(); show('logo'); } }).observe(hero);
};
document.readyState === 'complete' ? start().catch(() => {}) : addEventListener('load', () => start().catch(() => {}));
