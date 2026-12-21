// Einträge auf dem Einkaufszettel: { t: Text, done: besorgt, src: 'chat' | 'foto' | fehlt }
import { saveShopping, shopping } from '../legacy.js';

const ARTICLES = ['der', 'die', 'das', 'ein', 'eine'];

// Gleiche Sachen erkennen, auch bei anderer Schreibweise oder Mehrzahl
export function sameKey(text) {
  return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
    .filter((w) => w && !ARTICLES.includes(w))
    .map((w) => (w.length > 3 ? w.replace(/(en|n|e|s)$/, (end, _, at) => (at >= 3 ? '' : end)) : w))
    .join(' ');
}

// Der zuletzt aufgeschriebene Eintrag erscheint mit Schreib-Animation
let fresh = null;
export const isFresh = (item) => item === fresh;
export const clearFresh = () => { fresh = null; };

// Rückgabe: added = steht jetzt neu drauf, dup = stand schon drauf, undo = rückgängig machen (für den Chat)
export function addItem(input, src) {
  const text = String(input || '').trim().slice(0, 60);
  if (!text) return { dup: false, added: false };
  const known = shopping().find((item) => sameKey(item.t) === sameKey(text));
  if (known && !known.done) return { dup: true, added: false };
  if (known) {
    known.done = false;
    fresh = known;
    saveShopping();
    return { added: true, undo: () => { known.done = true; saveShopping(); } };
  }
  const item = { t: text.charAt(0).toUpperCase() + text.slice(1), done: false };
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
