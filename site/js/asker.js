// Runs the model away from the page: a question comes in, the id of the note that answers it goes out.
import { fetchModel } from './decide.js?v=34';
import { find } from './find.js?v=34';
let model = null;
fetchModel((k) => postMessage(['load', k])).then((m) => { model = m; postMessage(['ready']); }, () => postMessage(['fail']));
onmessage = ({ data: [id, text] }) => postMessage(['note', id, find(model.embed(text)).note]);
