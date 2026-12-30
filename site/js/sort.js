// Guidepoint: messages sorted into trays by a small language model. The slider sets how sure it has to be.
import { odds } from './decide.js?v=19'; import { MAIL } from './mail.js?v=19'; import { trays, best, cent, PERSON } from './trays.js?v=19'; import { TEAMS } from './decide.js?v=19';
const $ = (q) => document.querySelector(q), sure = $('#sure'), out = $('output[for=sure]'), own = $('#own'), note = $('.note'), tally = $('.tally'), plain = note.textContent, many = (n, a, b) => `${n} ${n === 1 ? a : b}`; let said = '';
const t = trays($('.trays'), { onchange: ({ sorted, person, wrong }) => { const s = said || `The model sorts ${sorted}. A person gets\u00a0${person}. ${wrong ? `${many(wrong, 'one goes', 'go')} to the wrong team.` : 'None go to the wrong team.'}`.replace('1 one goes', 'One goes'); if (s !== tally.textContent) tally.textContent = s; } });
(innerWidth < 640 ? MAIL.slice(0, 11).concat(MAIL.slice(14, 15)) : MAIL).forEach(([text, p]) => t.add(text, p)); t.place();
const set = () => { said = ''; out.textContent = sure.ariaValueText = `${sure.value}%`; t.need(sure.value / 100); }; sure.addEventListener('input', set); set(); requestAnimationFrame(() => requestAnimationFrame(() => $('.trays').classList.add('ready')));

/* Your own message. The model loads the first time you ask for it. */
let worker = null, ready = false, asked = 0, wants = null, mine = null;
const ask = (text) => { wants = text; if (ready) worker.postMessage([++asked, text.split(/\s+/)]); else note.textContent ||= ''; };
const start = () => {
  if (worker) return; note.textContent = 'Loading the model, 11 MB.'; worker = new Worker('/js/decider.js?v=19', { type: 'module' });
  worker.onmessage = ({ data: [kind, a, b] }) => {
    if (kind === 'load') note.textContent = `Loading the model, ${Math.round(a * 100)}% of 11 MB.`; else if (kind === 'ready') { ready = true; note.textContent = `Nothing you type leaves your browser. ${plain}`; if (wants) ask(wants); } else if (kind === 'fail') { note.textContent = 'The model didn’t load. Press “Sort it” to try again.'; worker.terminate(); worker = null; } else if (a === asked && wants) {
      const p = odds(b), k = best(p), ok = p[k] >= sure.value / 100; if (mine) t.drop(mine); mine = t.add(wants, p, true); said = ok ? `“${wants}” goes to ${TEAMS[k]}. The model is ${cent(p[k])}% sure.` : p[PERSON] > p[k] ? `“${wants}” doesn’t fit any team, so a person gets it.` : `The model is only ${cent(p[k])}% sure “${wants}” is for ${TEAMS[k]}, so a person gets it.`; mine.li.classList.add('new'); t.place(); requestAnimationFrame(() => requestAnimationFrame(() => mine.li.classList.remove('new'))); if (innerWidth <= 900) setTimeout(() => mine?.li.scrollIntoView({ block: 'center' }), 60); wants = null; } };
  worker.onerror = () => { note.textContent = 'This browser can’t run the model. The slider still works.'; };
};
own.addEventListener('focus', start); $('.own').addEventListener('submit', (e) => { e.preventDefault(); const text = own.value.trim() || own.placeholder; start(); ask(text); own.value = ''; });
