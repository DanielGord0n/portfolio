// The things a visitor can work. Each writes to `state`; run.js moves the objects on the slope to match.
import { SEQUENCES } from '../site/js/sequences.js';
import { ROME } from './rome.js';
const SEQ = SEQUENCES[2].rows;
export const STOPS = [-58, -122, -186, -240, -304, -372];
export const state = { pick: 0, talking: false, open: false, mouth: [0.05, 1], saying: false, shift: 9 };
const $ = (s) => document.querySelector(s);
export function demos(redraw) {
  // Guidepoint. The choice with the lowest expected cost wins.
  const sure = $('#sure'), harm = $('#harm');
  const decide = () => {
    const wrong = 1 - sure.value / 100, c = +harm.value;
    const cost = [wrong * c, 6 + wrong * 0.35 * c, 22 + wrong * 0.04 * c];
    state.pick = cost.indexOf(Math.min(...cost));
    $('#choice').textContent = ['It answers.', 'It looks it up first.', 'It asks a person.'][state.pick]; redraw();
  };
  sure.oninput = harm.oninput = decide; decide();

  // TellTours. A real sample story in the app's own voice.
  const audio = $('#rome'), words = ROME.cues.flat(), said = $('#said'), play = $('#play');
  const spans = ROME.cues.map((c) => c.map(([w]) => w).join(' '));
  const show = () => { let i = 0; ROME.cues.forEach((c, k) => { if (audio.currentTime >= c[0][1] - 0.1) i = k; }); const c = ROME.cues[i]; said.replaceChildren(...c.map(([w, t]) => { const s = document.createElement('span'); s.textContent = w + ' '; if (audio.currentTime < t) s.className = 'later'; return s; })); if (!audio.paused) requestAnimationFrame(show); };
  said.textContent = spans[0];
  play.onclick = () => audio.paused ? audio.play() : audio.pause();
  audio.onplay = () => { state.talking = true; play.textContent = 'Pause'; show(); redraw(); };
  audio.onpause = audio.onended = () => { state.talking = false; play.textContent = 'Hear it'; redraw(); };

  // Recivity. Three weeks in twelve seconds.
  let left = 21, on = false, was = 0; const days = $('#days');
  const label = () => { days.textContent = state.open ? 'Nobody checked in for 21 days. The vault is open to your family.' : `Opens in ${Math.ceil(left)} day${Math.ceil(left) === 1 ? '' : 's'}`; };
  const tick = (now) => { if (!on) return; left -= Math.min(0.1, (now - was) / 1000) * 21 / 12; was = now; if (left <= 0) { left = 0; on = false; state.open = true; } label(); redraw(); if (on) requestAnimationFrame(tick); };
  const go = () => { if (on || state.open) return; on = true; was = performance.now(); requestAnimationFrame(tick); };
  $('#checkin').onclick = () => { state.open = false; left = 21; label(); go(); redraw(); }; label();
  new IntersectionObserver(([e]) => { if (e.isIntersecting) go(); else on = false; }, { threshold: 0.6 }).observe($('#checkin'));

  // Avatars. Letters become mouth shapes: [how open, how wide].
  const shape = (c) => ({ a: [1, 1.1], e: [0.55, 1.3], i: [0.4, 1.35], y: [0.4, 1.3], o: [0.9, 0.7], u: [0.6, 0.5], w: [0.45, 0.45], m: [0, 1], b: [0, 1], p: [0, 1], f: [0.12, 1.1], v: [0.12, 1.1], l: [0.5, 1], r: [0.4, 0.8] })[c] || (/[a-z]/.test(c) ? [0.28, 1.05] : [0.03, 1]);
  let run = 0;
  const mouth = (text, ms) => { const id = ++run, t0 = performance.now(); state.saying = true; const step = (now) => { if (id !== run) return; const i = Math.max(0, Math.floor((now - t0) / ms)); if (i >= text.length) { state.mouth = [0.05, 1]; state.saying = false; redraw(); return; } state.mouth = shape(text[i].toLowerCase()); redraw(); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  $('#say').onsubmit = (e) => { e.preventDefault(); const text = $('#line').value.trim(); if (!text) return;
    if (!window.speechSynthesis) return mouth(text, 70);
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); let started = false;
    u.onstart = () => { started = true; mouth(text, 68); };
    u.onboundary = (b) => { if (b.name === 'word') mouth(text.slice(b.charIndex), 68); };
    u.onend = () => { run++; state.mouth = [0.05, 1]; state.saying = false; redraw(); };
    speechSynthesis.speak(u); setTimeout(() => { if (!started) mouth(text, 70); }, 500); };

  // The record. Every total is worked out here from the four rows.
  const slide = $('#shift'), sum = () => { const s = state.shift = +slide.value; const t = SEQ.map((r) => { let n = 0; for (let i = 0; i + s < r.length; i++) n += r[i] === r[i + s] ? 1 : -1; return n; }); $('#total').textContent = t.map((n, i) => (i ? (n < 0 ? ' − ' : ' + ') : n < 0 ? '−' : '') + Math.abs(n)).join('') + ' = ' + t.reduce((a, b) => a + b).toString().replace('-', '−'); redraw(); };
  slide.oninput = sum; sum();

  // The TellTours film plays over the page, and only loads when asked for.
  const film = $('#film'), video = film.querySelector('video');
  $('#watch').onclick = () => { audio.pause(); film.showModal(); video.play().catch(() => {}); };
  film.onclose = () => video.pause();
  film.onclick = (e) => { if (e.target === film) film.close(); };
}
