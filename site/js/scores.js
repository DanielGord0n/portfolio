// Guidepoint: 60 questions with known answers, in order of how well the model's pick fits. Drag the line to see what each setting costs.
import { TESTED, LINE } from './people.js?v=39';
const $ = (q) => document.querySelector(q), bars = $('.scores .bars'), chart = $('.chart'), cut = $('.cut'), slide = $('#line'), says = $('.scores .says'), pick = $('.scores .pick'), el = (t, x = '', c = '') => Object.assign(document.createElement(t), { textContent: x, className: c }), pc = (v) => Math.round(v * 100);
const TOP = .75, all = TESTED.map(([text, who, got, p]) => { const i = el('i'); i.style.setProperty('--p', p / TOP); if (!who.includes(got)) i.className = 'off'; bars.append(i); return { i, text, who, got, p, ok: who.includes(got) }; });
const read = (m) => { const on = m.p >= slide.value / 100; return `“${m.text}” ${on ? `goes to ${m.got}.` : `gets “nobody”. The best guess was ${m.got}.`} ${m.ok ? (on ? 'That’s right.' : 'That would have been right.') : m.who.length ? `It should be ${m.who.join(' or ')}.` : `Nobody at the studio knows this one${on ? '.' : ', so that’s right.'}`}`; };
let held = null;
const show = () => { const bad = all.filter((m) => !m.ok && m.p >= slide.value / 100), m = held || bad[0] || all.find((q) => q.p < slide.value / 100); all.forEach((q) => q.i.classList.toggle('on', q === held)); pick.textContent = read(m); };
const set = () => {
  const n = slide.value / 100, sent = all.filter((m) => m.p >= n), bad = sent.filter((m) => !m.ok), quiet = all.filter((m) => m.p < n), lost = quiet.filter((m) => m.ok).length, fair = quiet.filter((m) => !m.who.length).length;
  chart.style.setProperty('--n', n / TOP); cut.firstChild.textContent = slide.ariaValueText = `${slide.value} out of 100`; all.forEach((m) => m.i.classList.toggle('person', m.p < n));
  says.replaceChildren(...[[sent.length - bad.length + fair, 'of 60 come out right'], [bad.length, `${bad.length === 1 ? 'goes' : 'go'} to someone who can’t answer`], [lost, `${lost === 1 ? 'gets' : 'get'} “nobody”, though the model had the right person`]].map(([k, x]) => { const s = el('span'); s.append(el('b', String(k)), ' ', el('em', x)); return s; })); show();
};
slide.value = pc(LINE); slide.addEventListener('input', set); set();
// the line follows the pointer; the slider behind it is there for the keyboard
cut.addEventListener('pointerdown', (e) => { cut.setPointerCapture(e.pointerId); held = null; });
cut.addEventListener('pointermove', (e) => { if (!cut.hasPointerCapture(e.pointerId)) return; const r = chart.getBoundingClientRect(); slide.value = Math.round((r.bottom - e.clientY) / r.height * TOP * 100); set(); });
const at = (e) => { const r = bars.getBoundingClientRect(); held = all[Math.max(0, Math.min(all.length - 1, Math.floor((e.clientX - r.left) / r.width * all.length)))]; show(); };
bars.addEventListener('pointermove', at); bars.addEventListener('pointerdown', at); bars.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { held = null; show(); } });
