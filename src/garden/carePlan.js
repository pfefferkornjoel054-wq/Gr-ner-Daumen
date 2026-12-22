// Pflegeplan der nächsten 4 Wochen von der KI, für Beete und für Zimmerpflanzen
import { askJSON, gardenerPrompt, plants, savePlants, toast } from '../legacy.js';
import { isoDay, monday } from '../tasks.js';
import { weatherText } from '../weather/forecast.js';
import { isRoom, lightOf, plainName } from './rooms.js';

export const PLAN = '"prioritaet":Zahl 1 bis 3 (3 ist dringend),"aufgaben":[{"woche":Zahl 1 bis 4,"text":"kurz in einfachem Deutsch","prioritaet":Zahl 1 bis 3,"aufwand":Zahl 1 bis 3}]';
const FORMAT = `Antworte NUR mit JSON: {${PLAN}}`;
const tried = new WeakSet(); // je Pflanze nur ein Versuch, bis die App neu geladen wird

function level(value, fallback, max = 3) {
  const n = Math.round(+value);
  return n >= 1 && n <= max ? n : fallback;
}

// Zu lange Texte nach einem ganzen Wort kürzen
function shorten(text, max) {
  return text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, '') + ' …';
}

function question(plant) {
  const problem = plant.diag ? ` (Problem: ${plant.diag})` : '';
  const today = `Heute ist der ${new Date().toLocaleDateString('de-DE')}. `;
  if (!isRoom(plant.bed)) {
    return today + weatherText() + `Pflanze: "${plant.name}"${problem}. Erstelle einen Pflegeplan für die nächsten 4 Wochen mit höchstens 2 Aufgaben pro Woche und bewerte, wie wichtig die Pflanze jetzt ist. ` + FORMAT;
  }
  const light = lightOf(plant.bed);
  return today + `Zimmerpflanze: "${plant.name}"${problem}, steht im Raum "${plainName(plant.bed)}"${light ? ` (Lage: ${light})` : ''}. ` +
    'Erstelle einen Pflegeplan für die nächsten 4 Wochen mit höchstens 2 Aufgaben pro Woche für eine Pflanze in der Wohnung. ' +
    'Berücksichtige Jahreszeit, Licht am Standort und Heizungsluft: Gießen nach Fingerprobe, Düngen, Blätter abstauben, Drehen zum Licht, Standort prüfen, Umtopfen nur wenn nötig. ' +
    'Bewerte, wie wichtig die Pflanze jetzt ist. ' + FORMAT;
}

export function setPlan(plant, plan, keep = []) {
  plant.pri = level(plan.prioritaet, 2);
  plant.cs = isoDay(monday());
  const tasks = (plan.aufgaben || []).slice(0, 8)
    .map((x) => ({ t: shorten(String(x.text || '').trim(), 200), wk: level(x.woche, 1, 4) - 1, pri: level(x.prioritaet, plant.pri), eff: level(x.aufwand, 2), done: false }))
    .filter((task) => task.t);
  plant.cal2 = [...keep, ...tasks];
}

// Vor dem Speichern einer neuen Pflanze aufrufen, sonst fragt ensureCarePlans() ein zweites Mal
export async function makeCarePlan(plant, { report = false } = {}) {
  tried.add(plant);
  try {
    const plan = await askJSON(gardenerPrompt() + question(plant), { cache: false, modelTier: 'quick' });
    setPlan(plant, plan);
    savePlants();
    toast(`Plan und Priorität für ${plant.name} sind im Wochenplan`);
  } catch (e) {
    if (report) toast('Der Plan ist gerade nicht möglich. Bitte später noch einmal versuchen.');
  }
}

export function ensureCarePlans() {
  for (const plant of plants()) if (!plant.cal2 && !tried.has(plant)) makeCarePlan(plant);
}
