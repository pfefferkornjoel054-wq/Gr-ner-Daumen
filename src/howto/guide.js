// Anleitung zu einer Aufgabe von der KI, je nach Erfahrung unterschiedlich genau. Fertige Anleitungen bleiben auf dem Gerät.
import { askJSON, gardenerPrompt, settings } from '../legacy.js';
import { isRoom, plainName } from '../garden/rooms.js';

const KEY = 'ghow';
const MAX_SAVED = 60;
export const BEGINNER = 'Anfänger';

const LEVELS = {
  [BEGINNER]: 'Die Person macht das zum ersten Mal. Erkläre in 5 bis 8 kleinen Schritten, was genau zu tun ist und woran man die richtige Stelle erkennt. Nenne Mengen, Abstände und die beste Tageszeit. Erkläre jedes Fachwort. Nenne 2 bis 3 typische Anfängerfehler.',
  'mit etwas Erfahrung': 'Die Person kennt die Grundlagen. Erkläre in 3 bis 5 Schritten mit den wichtigsten Mengen und nenne 1 bis 2 häufige Fehler.',
  'sehr erfahren': 'Die Person ist sehr erfahren. Nenne in höchstens 3 knappen Schritten nur das Entscheidende, ohne Grundlagen, und höchstens 1 Fehler, den auch Erfahrene machen.'
};
const FORMAT = 'Antworte NUR mit JSON: {"dauer":"ungefähre Dauer, kurz","werkzeug":["was man braucht, höchstens 5, kurz"],"schritte":["ein Schritt, 1 bis 2 kurze Sätze, ohne Nummer"],"fehler":["was man vermeiden soll, 1 kurzer Satz"],"fertig":"woran man merkt, dass es gelungen ist, 1 kurzer Satz"}';

export const levelNow = () => (LEVELS[settings().erf] ? settings().erf : 'mit etwas Erfahrung');

function readSaved() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
}
function save(key, guide) {
  const all = readSaved();
  delete all[key];
  all[key] = guide;
  const entries = Object.entries(all).slice(-MAX_SAVED);
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries))); } catch (e) { /* Speicher voll: beim nächsten Mal neu fragen */ }
}

const line = (value, max = 400) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const lines = (value, count) => (Array.isArray(value) ? value : []).map((x) => line(x)).filter(Boolean).slice(0, count);

function question(task, plant, level) {
  let about = '';
  if (plant) {
    about = ` Es geht um die Pflanze "${plant.name}"${plant.diag ? ` (Problem: ${plant.diag})` : ''}`;
    if (plant.bed) about += isRoom(plant.bed) ? `, sie steht in der Wohnung im Raum "${plainName(plant.bed)}"` : `, sie steht draußen im Beet "${plant.bed}"`;
    about += '.';
  }
  return `Heute ist der ${new Date().toLocaleDateString('de-DE')}. Schreibe eine Anleitung für diese Aufgabe: "${task.t}".${about} ` +
    `Für diese Anleitung gilt: ${LEVELS[level]} Einfache Sprache, die Person wird mit Sie angesprochen. Warne kurz, wenn etwas giftig oder gefährlich ist. ` + FORMAT;
}

const keyFor = (task, plant, level) => JSON.stringify([task.t, plant ? [plant.name, plant.diag || '', plant.bed || ''] : '', level, localStorage.getItem('gl') || 'de']);

export const savedGuide = (task, plant, level) => readSaved()[keyFor(task, plant, level)] || null;

export async function fetchGuide(task, plant, level) {
  const raw = await askJSON(gardenerPrompt() + question(task, plant, level), { cache: false, modelTier: 'quick' });
  const guide = { time: line(raw.dauer, 60), tools: lines(raw.werkzeug, 5), steps: lines(raw.schritte, 8), mistakes: lines(raw.fehler, 3), done: line(raw.fertig) };
  if (!guide.steps.length) throw new Error('Leere Anleitung');
  save(keyFor(task, plant, level), guide);
  return guide;
}
