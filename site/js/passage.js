// MCG: read the file properly and the passage that was in it comes out of the wall, letter by letter.
import { garble } from './garble.js?v=37';
const box = document.querySelector('.garble'), got = box.querySelector('.got b'), hid = box.querySelector('.hid'), go = box.querySelector('.read'), none = got.textContent, lost = hid.textContent, WORDS = 'We’re open nine to six, Monday to Thursday, and we close at four on Fridays.', w = garble(box.querySelector('.wall'), WORDS, box.querySelector('.say'));
let on = false;
go.addEventListener('click', () => { on = !on; w.to(on ? 1 : 0); hid.textContent = on ? `The stored passage now reads: ${WORDS}` : lost; got.textContent = on ? '“We close at four on Fridays.”' : none; go.textContent = on ? 'Break it again' : 'Read the file properly'; });
// "How it works" opens the folded part and goes to it.
document.querySelector('.onto a').addEventListener('click', (e) => { if (e.target.textContent !== 'How it works') return; e.preventDefault(); const how = document.querySelector('.how'); how.open = true; how.scrollIntoView({ block: 'center' }); });
