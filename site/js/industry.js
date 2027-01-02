// Guidepoint: ask about any industry and see what the model thinks. Then set how sure it has to be before it answers.
import { board, SURE } from './odds.js?v=40'; import { NAMES, TESTED } from './tested.js?v=40';
const $ = (q) => document.querySelector(q), box = $('#q'), note = $('.try .note'), picks = [...document.querySelectorAll('.try .picks button')], draw = board($('.odds'), $('.verdict'));
const known = (q) => TESTED.find((t) => t[0] === q)?.[2]; let worker = null, ready = false, last = 0, waiting = false;
const fit = () => { box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`; };
const start = () => { if (worker) return; note.textContent = 'Loading the model, 11 MB'; worker = new Worker('/js/scorer.js?v=40', { type: 'module' });
  worker.onmessage = ({ data: [kind, a, odds] }) => { if (kind === 'load') note.textContent = `Loading the model, ${Math.round(a * 100)}%`; else if (kind === 'ready') { ready = true; note.textContent = 'The model runs in your browser. Nothing you type is sent anywhere.'; if (waiting) ask(); } else if (kind === 'fail') { note.textContent = 'The model didn’t load. Press the button to try again.'; worker.terminate(); worker = null; } else if (a === last) draw(odds); };
  worker.onerror = () => { note.textContent = 'This browser can’t run the model. The examples still work.'; }; };
const ask = () => { const q = box.value.replace(/\s+/g, ' ').trim(); picks.forEach((b) => b.setAttribute('aria-pressed', b.textContent === q)); if (!q) return; const k = known(q); if (k) { last++; return draw(k); } start(); waiting = !ready; if (ready) worker.postMessage([++last, q]); };
picks.forEach((b) => b.addEventListener('click', () => { box.value = b.textContent; fit(); ask(); }));
let timer = 0; box.addEventListener('input', () => { fit(); start(); clearTimeout(timer); timer = setTimeout(ask, 350); }); box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ask(); box.blur(); } }); $('.try form').addEventListener('submit', (e) => { e.preventDefault(); ask(); });
addEventListener('resize', fit); document.fonts.ready.then(fit); ask();
/* The test: every question at the line you set */
const line = $('#line'), says = $('.says'), all = $('.tests'), spans = TESTED.map(([q, want, odds]) => { const s = document.createElement('li'); s.textContent = q; s.title = want < 0 ? 'None of the six' : NAMES[want]; s.top = Math.max(...odds); s.right = odds.indexOf(s.top) === want; all.append(s); return s; });
const set = () => { const at = line.value / 100; let yes = 0, bad = 0; spans.forEach((s) => { const on = s.top >= at; yes += on; bad += on && !s.right; s.className = !on ? 'held' : s.right ? '' : 'bad'; }); $('.at').textContent = `${line.value}%`; line.setAttribute('aria-valuetext', `${line.value} percent`);
  const held = spans.length - yes; says.textContent = `It answers ${yes} of the ${spans.length} questions and gets ${bad ? `${bad} wrong` : yes ? 'none wrong' : 'nothing wrong'}. ${held ? `The other ${held} go to a person.` : 'No question goes to a person.'}`; };
line.value = SURE * 100; line.addEventListener('input', set); set();
