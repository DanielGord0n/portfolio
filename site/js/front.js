// Home: the app recording plays while you can see it, and the film loads when you press play.
const $ = (q) => document.querySelector(q), calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData, light = matchMedia('(prefers-color-scheme: light)').matches;
const v = $('.phone video'), hold = $('.hold'), type = (x) => (x.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4'); let held = calm;
if (light) v.poster = '/media/ride-light-poster.webp'; hold.hidden = false;
const play = () => { if (!v.src) v.src = `/media/ride${light ? '-light' : ''}.${type(v)}`; v.play().catch(() => {}); }, label = () => { hold.textContent = held ? 'Play' : 'Pause'; }; label();
let seen = false; new IntersectionObserver((l) => { seen = l.at(-1).isIntersecting; if (seen && !held) play(); else v.pause(); }, { rootMargin: '60px' }).observe(v);
hold.addEventListener('click', () => { held = !held; held ? v.pause() : play(); label(); });
$('.play').addEventListener('click', (e) => { const f = Object.assign(document.createElement('video'), { controls: true, playsInline: true, src: `https://telltours.com/assets/film/telltours-film-r41-${innerWidth > 900 ? 1080 : 720}.mp4` }); f.setAttribute('aria-label', 'The TellTours film'); e.currentTarget.replaceWith(f); f.focus(); f.play().catch(() => {}); });
const top = () => document.body.classList.toggle('down', scrollY > 24); addEventListener('scroll', top, { passive: true }); top();
// the film's own silent trailer runs behind its play button
const t = $('.play video'); if (!calm) new IntersectionObserver((l) => { if (l.at(-1).isIntersecting) { t.src ||= '/media/film-loop-1.mp4'; t.play().catch(() => {}); } else t.pause(); }).observe(t);
// Guidepoint: real scores from the test on that page
import { board } from './odds.js?v=40'; import { TESTED } from './tested.js?v=40';
const draw = board($('.odds'), $('.ask1 .verdict')), q = $('.ask1 .q'), some = ['How do wind farms deal with low prices at night?', 'Why are electricity prices rising near data centres?', 'What do surgeons want from a new knee implant?', 'Are warehouses replacing forklifts with robots?', 'Is this a good idea?', 'What makes a borrower refinance?']; let at = 0;
const show = () => { q.textContent = some[at]; draw(TESTED.find((x) => x[0] === some[at])[2]); }; show(); $('.another').addEventListener('click', () => { at = (at + 1) % some.length; show(); });
