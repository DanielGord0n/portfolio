// The TellTours page: the fact check and the screen recording.
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, light = matchMedia('(prefers-color-scheme: light)');
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const near = (node, on, off, margin = '0px') => new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off?.()), { rootMargin: margin }).observe(node);

/* The recording */
const ride = $('.phone video'), rideBtn = $('.vid'); let held = still;
const setRide = () => { const n = light.matches ? 'ride-light' : 'ride', on = !ride.paused; ride.poster = `/media/${n}-poster.webp`; ride.replaceChildren(...['webm', 'mp4'].map((t) => { const s = el('source'); s.src = `/media/${n}.${t}`; s.type = `video/${t}`; return s; })); ride.load(); if (on) ride.play().catch(() => {}); };
const label = () => { rideBtn.textContent = ride.paused ? 'Play' : 'Pause'; }; ride.addEventListener('play', label); ride.addEventListener('pause', label); label();
near(ride, () => { if (!ride.firstElementChild) { setRide(); light.addEventListener('change', setRide); } }, null, '600px');
near(ride, () => { if (!held) ride.play().catch(() => {}); }, () => ride.pause());
rideBtn.addEventListener('click', () => { held = !ride.paused; held ? ride.pause() : ride.play(); });

/* The check. Words that carry no fact are ignored; the rest are cut to a rough stem and looked up in the source. */
const STOP = new Set('a an the it its is was were be been and or of to in on at for by with from that this these those his her their they he she who which as did do does had has have ever even also could can would up out into there then than when while only'.split(' '));
const stem = (w) => w.replace(/(ing|ed|es|s|ly)$/, '').replace(/(.)\1$/, '$1'), words = (t) => t.toLowerCase().replace(/(\d),(\d)/g, '$1$2').match(/[\p{L}\d]+/gu) || [];
const source = words($('.source').textContent), known = new Set(source.map(stem)), nums = new Set(source.filter((w) => /\d/.test(w))), SUPER = /^(most|only|first|last|never|always|all|every|\w{3,}est)$/;
const reason = (t) => {
  const all = words(t), odd = all.find((w) => /\d/.test(w) && !nums.has(w)); if (odd) return `Not in the source: ${/^\d{5,}$/.test(odd) ? Number(odd).toLocaleString('en') : odd}`;
  const top = all.find((w) => SUPER.test(w) && !source.includes(w)); if (top) return `Not in the source: ${top}`;
  if (all.some((w) => /^(not|no|never|didn|wasn|couldn)$/.test(w))) return 'The source doesn’t back this up.';
  const body = all.filter((w) => !STOP.has(w) && !/\d/.test(w)), miss = body.filter((w) => !known.has(stem(w)));
  if (!body.length || miss.length / body.length > .34) return miss.length ? `Not in the source: ${miss.slice(0, 3).join(', ')}` : 'There’s nothing here to check.';
  return '';
};
const lines = $('.lines'), judge = (li) => { const why = reason(li.dataset.text); li.className = why ? 'cut' : 'ok'; li.replaceChildren(el('span', li.dataset.text), el('small', why || 'Backed up by the source')); };
for (const li of lines.children) li.dataset.text = li.textContent;
near(lines, async () => { if (lines.dataset.done) return; lines.dataset.done = 1; for (const li of [...lines.children]) { if (!still) await new Promise((r) => setTimeout(r, 450)); judge(li); } }, null, '0px 0px -30% 0px');
$('.own').addEventListener('submit', (e) => { e.preventDefault(); const i = $('#own'), li = el('li'); li.dataset.text = i.value.trim() || i.placeholder; $('.lines .mine')?.remove(); lines.append(li); judge(li); li.classList.add('mine'); lines.setAttribute('aria-live', 'polite'); });
