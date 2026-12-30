// The checks TellTours runs on a story before you hear it, shortened. Same rules, same limits as in the app.
// A sentence goes if it has a number or a name the source doesn't, calls something the first or tallest when the source doesn't,
// or shares too few of its words with the source.
const COMMON = new Set('the and that this with from into have has had were was are for its his her their they them there here which while when where what who whom whose been being also than then very more most much many some such only just over under about after before other these those each both onto upon your you our out off not nor but yet can could would should will shall may might must did does done make made like even ever still today year years one two three first second'.split(' '));
const SUPER = /\b(only|last|first|oldest|newest|largest|biggest|smallest|tallest|highest|longest|earliest|unique|rare|rarest|sole|never|greatest|finest|best|worst|remaining|surviv\w*)\b/gi;
const SAME = [['largest', 'biggest', 'greatest'], ['last', 'final', 'latest'], ['first', 'original', 'earliest'], ['only', 'sole', 'unique'], ['tallest', 'highest'], ['oldest', 'earliest', 'first']];
const ENOUGH = .35, SHORT = 4, plain = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").replace(/\u2011/g, '-').replace(/(\d),(\d{3})\b/g, '$1$2');
const stem = (w) => w.replace(/ies$/, 'y').replace(/(ing|ed|es|s|ly)$/, '').slice(0, 7), words = (t) => (plain(t).toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !COMMON.has(w));
export const sentences = (t) => t.trim().split(/(?<=[.!?]["”]?)\s+/);
/** Too few real words for the check to judge */
export const brief = (t) => words(t).length < SHORT;
// Why a sentence is cut, or an empty string when it stays
export function claim(sentence, source) {
  const s = plain(sentence), src = plain(source), low = src.toLowerCase();
  const n = (s.match(/\b\d{3,}(?:\.\d+)?\b/g) || []).find((v) => !(src.match(/\d+(?:\.\d+)?/g) || []).includes(v)); if (n) return `${n} isn’t in the source`;
  const name = (s.replace(/^\s*(The|A|An|In|On|At|It|When|After|Before)\s/, '').match(/\b[A-Z][\w'-]+(?:\s+[A-Z][\w'-]+)+/g) || []).find((v) => !low.includes(v.toLowerCase())); if (name) return `${name} isn’t in the source`;
  const top = [...s.matchAll(SUPER)].map((m) => m[1].toLowerCase()).find((w) => !low.includes(w) && !SAME.some((g) => g.includes(w) && g.some((v) => low.includes(v)))); if (top) return `The source never says “${top}”`;
  const all = words(s); if (all.length < SHORT) return ''; const known = new Set(words(src).map(stem)), hit = all.filter((w) => known.has(stem(w))).length;
  return hit / all.length < ENOUGH ? `${hit ? `Only ${hit}` : 'None'} of its ${all.length} main words ${hit === 1 ? 'is' : 'are'} in the source` : '';
}
