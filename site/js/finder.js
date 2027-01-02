// Runs the model away from the page: a message comes in, who fits it goes out.
import { fetchModel } from './decide.js?v=34'; import { match, asks } from './match.js?v=34'; import { KNOWN } from './known.js?v=34';
let model = null; const m = match(KNOWN);
fetchModel((k) => postMessage(['load', k])).then((x) => { model = x; postMessage(['ready']); }, () => postMessage(['fail']));
onmessage = ({ data: [id, text] }) => { if (!model) return; const e = model.embed(text); postMessage(['who', id, asks(KNOWN, e), m.score(e)]); };
