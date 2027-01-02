// About: pick a project and the tools it used light up.
const kit = document.querySelector('.kit'), all = (q) => [...kit.querySelectorAll(q)];
const pick = (id) => {
  for (const b of all('button')) b.setAttribute('aria-pressed', b.dataset.p === id);
  for (const w of all('.words li')) w.classList.toggle('lit', w.dataset.in.split(' ').includes(id));
  for (const p of all('.where p')) p.hidden = p.dataset.p !== id;
};
kit.classList.add('on');
for (const b of all('button')) {
  b.addEventListener('click', () => pick(b.dataset.p));
  b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(b.dataset.p));
}
