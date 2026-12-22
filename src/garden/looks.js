// Aussehen einer Pflanze: erst nach dem Namen, dann von der KI verfeinert und im Plan gespeichert
import { askJSON, notifyChange } from '../legacy.js';
import { clamp } from './geometry.js';
import { map, saveMap } from './map.js';
import { FORMS, knownLook, lookKey, plantSprite } from './plantArt.js';
import { hash } from './random.js';

export const lookOf = (name) => map.looks[lookKey(name)] || knownLook(name);
export const plantPicture = (name, pot) => `<svg viewBox="0 0 100 100" aria-hidden="true">${plantSprite(lookOf(name), hash(name), pot, true)}</svg>`;

const color = (value) => (/^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : '');

const asked = new Set(); // je Name nur eine Frage, bis die App neu geladen wird

// Ohne KI bleibt die eigene Zeichnung
export async function refineLook(name) {
  const key = lookKey(name);
  if (!key || map.looks[key] || asked.has(key)) return;
  asked.add(key);
  try {
    const r = await askJSON(`Pflanze: "${name}". Beschreibe ihr Aussehen für eine kleine Zeichnung. Antworte NUR mit JSON: {"form":eines von ${JSON.stringify(FORMS)}` +
      ',"gruen":"#hex der Blattfarbe","bluete":"#hex der Blütenfarbe oder leer","frucht":"#hex der Fruchtfarbe oder leer","hoehe":Zahl in Metern als ausgewachsene Höhe}', { cache: true, modelTier: 'quick' });
    if (!FORMS.includes(r.form)) return;
    map.looks[key] = { f: r.form, g: color(r.gruen) || '#3f7a3a', b: color(r.bluete), fr: color(r.frucht), h: clamp(+r.hoehe || 0.6, 0.1, 12) };
    saveMap();
    notifyChange();
  } catch (e) { /* bleibt bei der eigenen Zeichnung */ }
}
