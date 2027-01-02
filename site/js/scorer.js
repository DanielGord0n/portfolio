// Runs the model away from the page: a question comes in, six scores go out.
import { fetchModel } from './decide.js?v=40'; import { judge } from './judge.js?v=40'; import { KNOWN } from './industries.js?v=40';
let model = null; const j = judge(KNOWN);
fetchModel((k) => postMessage(['load', k])).then((m) => { model = m; postMessage(['ready']); }, () => postMessage(['fail']));
onmessage = ({ data: [id, q] }) => { if (model) postMessage(['odds', id, j(model.embed(q)).odds]); };
