// Six industries with the model's score for each. The line under a name is as long as its score.
import { NAMES } from './tested.js?v=40';
export { SURE } from './judge.js?v=40'; import { SURE } from './judge.js?v=40';
export const board = (ol, verdict) => { const rows = NAMES.map((n) => { const li = document.createElement('li'); li.innerHTML = `<b>${n}</b><output></output><i></i>`; ol.append(li); return li; });
  return (odds) => { const best = odds.indexOf(Math.max(...odds)), sure = odds[best] >= SURE; rows.forEach((li, i) => { li.children[1].textContent = `${Math.round(odds[i] * 100)}%`; li.style.setProperty('--p', odds[i]); li.classList.toggle('best', sure && i === best); });
    verdict.textContent = sure ? `${NAMES[best]}.` : 'Not sure. A person should read this one.'; }; };
