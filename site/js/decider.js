// Runs the model away from the page, so typing never waits for it.
import { fetchModel } from './decide.js?v=22';
let decide = null, latest = 0;
fetchModel((k) => postMessage(['load', k])).then((d) => { decide = d; postMessage(['ready']); }, () => postMessage(['fail']));
const rest = () => new Promise((r) => setTimeout(r));
onmessage = async ({ data: [id, words] }) => { // the answer first, then what each word did, unless a newer message has come in
  latest = id; if (!decide) return; await rest(); if (id !== latest) return; const near = decide(words.join(' ')); postMessage(['answer', id, near, []]); const without = []; if (words.length > 1) for (let i = 0; i < words.length; i++) { await rest(); if (id !== latest) return; without.push(decide(words.filter((_, k) => k !== i).join(' '))); } postMessage(['answer', id, near, without]);
};
