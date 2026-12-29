// Guidepoint: a decision model scores each email, and the slider decides which ones it may sort alone.
const $ = (q) => document.querySelector(q), el = (t, x = '', c = '') => Object.assign(document.createElement(t), { textContent: x, className: c }), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEAMS = ['Help', 'Billing', 'Bugs', 'A person'], MAIL = [ // text, [Help, Billing, Bugs], the right team
  ['I still can’t log in', [97, 1, 2], 0], ['Resend my March invoice', [6, 93, 1], 1], ['Charged twice, locked out', [78, 21, 1], 1], ['Export button does nothing', [11, 1, 88], 2], ['Can I switch to monthly?', [28, 71, 1], 1], ['Question about security', [57, 24, 19], 0],
  ['The app keeps closing', [5, 1, 94], 2], ['My card was declined', [16, 83, 1], 1], ['How do I add a teammate?', [96, 3, 1], 0], ['Chart is blank on my phone', [18, 1, 81], 2], ['Refund for last month', [4, 95, 1], 1], ['It’s slow since Tuesday', [46, 1, 53], 2]];
const field = $('.field'), sure = $('#sure2'), out = $('output[for=sure2]'), tally = $('.tally'), scores = $('.scores'), fs = $('.fs');
const trays = TEAMS.map((t) => { const li = el('li', t); $('.trays').append(li); return li; }), cards = MAIL.map(([text]) => { const li = el('li'); li.innerHTML = '<svg viewBox="0 0 256 256" aria-hidden="true"><path fill="currentColor" d="M224 48H32a8 8 0 0 0-8 8v136a16 16 0 0 0 16 16h176a16 16 0 0 0 16-16V56a8 8 0 0 0-8-8m-96 85.15L52.57 64h150.86ZM40 192V74.19l82.59 75.71a8 8 0 0 0 10.82 0L216 74.19V192Z"/></svg>'; li.append(el('span', text)); $('.cards').append(li); return li; });
const bars = TEAMS.slice(0, 3).map((t) => { const i = el('i'), e = el('em'); scores.append(el('span', t), i, e); return [i, e]; });
const best = (k) => { const p = MAIL[k][1]; return p.indexOf(Math.max(...p)); }, to = (k) => (MAIL[k][1][best(k)] >= +sure.value ? best(k) : 3);
let done = 0, open = -1; // emails sorted so far, and the one being read
const place = () => {
  const { width: W, height: H } = field.getBoundingClientRect(), small = W < 700, gap = small ? 14 : 24, cw = small ? W : (W - gap * 3) / 4, ch = small ? 42 : Math.max(38, Math.min(58, H * .105)), big = small ? 1 : 1.32, top = small ? 190 : Math.max(118, H * .3), n = [0, 0, 0, 0], above = [0, 0, 0, 0], full = [0, 0, 0, 0];
  for (let k = 0; k < done; k++) full[to(k)]++;
  if (small) for (let k = 0; k < done; k++) above[to(k)]++;
  const label = small ? 38 : Math.max(46, H * .1), step = small ? 46 : ch + 7, room = H - top - label - ch, X = (i) => (small ? 0 : i * (cw + gap)), Y = (i) => (small ? top + above.slice(0, i).reduce((a, b) => a + b, 0) * step + i * (label + 14) : top);
  trays.forEach((t, i) => { t.style.cssText = `left:${X(i)}px;top:${Y(i)}px;width:${cw}px`; });
  const mid = small ? 0 : cw + gap; scores.style.cssText = small ? `left:0;right:0;top:${ch + 22}px` : `left:${mid + cw * big + 48}px;right:0;top:0;height:${top - 34}px;align-content:start`;
  cards.forEach((c, k) => {
    let x, y, s = 1, z; if (k < done) { const t = to(k); x = X(t); y = Y(t) + label + n[t]++ * (small ? step : Math.min(step, room / Math.max(1, full[t] - 1))); z = 10 + n[t]; c.classList.toggle('bad', t < 3 && t !== MAIL[k][2]); }
    else { c.classList.remove('bad'); if (k === open) { x = mid; y = 0; s = big; z = 40; } else { const q = k - done - (open >= 0 ? 1 : 0); x = small ? W + 40 : q * 6; y = q * 6; z = 30 - k; } }
    c.style.width = `${cw}px`; c.style.height = `${ch}px`; c.style.zIndex = z; c.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  });
};
const count = () => { const at = +sure.value; out.textContent = sure.ariaValueText = `${at}%`; let auto = 0, bad = 0; MAIL.forEach((m, k) => { const t = to(k); if (t < 3) { auto++; if (t !== m[2]) bad++; } }); tally.textContent = `${auto} of ${MAIL.length} sorted without a person${auto ? (bad ? `, ${bad} to the wrong team` : ', all correctly') : ''}.`; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let started = false;
const run = async () => {
  if (started) return; started = true; if (still) { done = MAIL.length; place(); fs.classList.add('on'); return; } await wait(350);
  for (let k = 0; k < MAIL.length; k++) {
    const quick = k > 1; open = k; bars.forEach(([i, e]) => { i.style.setProperty('--w', '0%'); i.className = ''; e.textContent = ''; }); place(); await wait(quick ? 260 : 620); scores.classList.add('on');
    MAIL[k][1].forEach((p, j) => { bars[j][0].style.setProperty('--w', `${p}%`); bars[j][0].className = j === best(k) ? 'best' : ''; bars[j][1].textContent = `${p}%`; }); await wait(quick ? 420 : 1500); scores.classList.remove('on'); open = -1; done = k + 1; place(); await wait(quick ? 120 : 420);
  }
  fs.classList.add('on');
};
sure.addEventListener('input', () => { count(); place(); }); count(); field.classList.add('ready'); place(); new ResizeObserver(place).observe(field);
new IntersectionObserver(([e]) => { if (e.isIntersecting) run(); }, { rootMargin: '0px 0px -35% 0px' }).observe(field);
new IntersectionObserver(([e]) => document.body.classList.toggle('green', e.isIntersecting), { rootMargin: '-40px 0px -95% 0px' }).observe($('.gp2'));
