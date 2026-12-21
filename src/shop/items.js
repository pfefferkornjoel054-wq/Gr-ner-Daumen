// Einträge auf dem Einkaufszettel: { t: Text, done: besorgt, src: 'chat' | 'foto' | fehlt }
import { saveShopping, shopping } from '../legacy.js';
import { capitalize, matchKey } from '../words.js';

// Der zuletzt aufgeschriebene Eintrag erscheint mit Schreib-Animation
let fresh = null;
export const isFresh = (item) => item === fresh;
export const clearFresh = () => { fresh = null; };

// Rückgabe: added = steht jetzt neu drauf, dup = stand schon drauf, undo = rückgängig machen (für den Chat)
export function addItem(input, src) {
  const text = String(input || '').trim().slice(0, 60);
  if (!text) return { dup: false, added: false };
  const known = shopping().find((item) => matchKey(item.t) === matchKey(text));
  if (known && !known.done) return { dup: true, added: false };
  if (known) {
    known.done = false;
    fresh = known;
    saveShopping();
    return { added: true, undo: () => { known.done = true; saveShopping(); } };
  }
  const item = { t: capitalize(text), done: false };
  if (src) item.src = src;
  fresh = item;
  shopping().push(item);
  saveShopping();
  return { added: true, undo: () => removeItem(item) };
}

export function toggleItem(item) {
  item.done = !item.done;
  clearFresh();
  saveShopping();
}

export const removeItem = (item) => saveShopping(shopping().filter((x) => x !== item));
export const removeDone = () => saveShopping(shopping().filter((x) => !x.done));

export function asText(items) {
  const lines = (done, mark) => items.filter((x) => !!x.done === done).map((x) => mark + ' ' + x.t);
  return ['🛒 Einkaufszettel', ...lines(false, '⬜'), ...lines(true, '✅')].join('\n');
}
