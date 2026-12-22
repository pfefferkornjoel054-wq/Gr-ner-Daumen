// Ist ein Pflegeplan nach vier Wochen zu Ende, holt die App von selbst den nächsten.
// Mehrere Pflanzen teilen sich eine KI-Anfrage, damit das Tageslimit für eigene Fragen bleibt.
import { askJSON, gardenerPrompt, plants, savePlants, syncNow, syncReady, toast } from '../legacy.js';
import { WEEK, atNoon, isoDay, monday } from '../tasks.js';
import { weatherText } from '../weather/forecast.js';
import { PLAN, setPlan } from './carePlan.js';
import { isRoom, lightOf, plainName } from './rooms.js';

const WEEKS = 4;
const PER_REQUEST = 4;
const PER_DAY = 3; // Anfragen; was übrig bleibt, kommt am nächsten Tag dran
const KEY = 'grenew'; // { day, n }: Anfragen von heute
const RETRY = 36e5; // nach einem Fehler erst in einer Stunde wieder
let busy = false;
let pausedUntil = 0;

const isOver = (plant) => !!plant.cal2 && !!plant.cs && Date.now() >= atNoon(plant.cs).getTime() - WEEK / 14 + WEEKS * WEEK; // ab Montag 0 Uhr
const due = () => plants().filter(isOver).sort((a, b) => (a.cs < b.cs ? -1 : a.cs > b.cs ? 1 : 0)).slice(0, PER_REQUEST);

function usedToday() {
  try {
    const { day, n } = JSON.parse(localStorage.getItem(KEY)) || {};
    return day === isoDay(new Date()) ? n : 0;
  } catch (e) { return 0; }
}

function describe(plant, i) {
  const light = isRoom(plant.bed) && lightOf(plant.bed);
  const place = isRoom(plant.bed) ? `Zimmerpflanze im Raum "${plainName(plant.bed)}"${light ? ` (Lage: ${light})` : ''}` : plant.bed ? `draußen im Beet "${plant.bed}"` : '';
  const names = (done) => plant.cal2.filter((task) => !!task.done === done).slice(0, 8).map((task) => task.t.slice(0, 60)).join('; ') || 'nichts';
  return `${i + 1}. "${plant.name}"${plant.diag ? ` (Problem: ${plant.diag})` : ''}${place ? ', ' + place : ''}. Zuletzt erledigt: ${names(true)}. Nicht erledigt: ${names(false)}.`;
}

function question(list) {
  return `Heute ist der ${new Date().toLocaleDateString('de-DE')}. ${weatherText()}Die Pflegepläne dieser Pflanzen sind abgelaufen:\n${list.map(describe).join('\n')}\n` +
    'Erstelle für jede Pflanze den Plan für die nächsten 4 Wochen mit höchstens 2 Aufgaben pro Woche, passend zur Jahreszeit. ' +
    'Nimm nicht Erledigtes nur auf, wenn es jetzt noch sinnvoll ist. Wiederhole Erledigtes nur, wenn es wieder nötig ist. Bewerte, wie wichtig die Pflanze jetzt ist. ' +
    `Antworte NUR mit JSON: {"plaene":[{"nr":Nummer der Pflanze,${PLAN}}]}`;
}

// Was die Person selbst auf einen späteren Tag gelegt hat, bleibt stehen
function postponed(plant) {
  const today = isoDay(new Date());
  const start = monday().getTime();
  return plant.cal2
    .filter((task) => !task.done && ((task.fix && task.dd >= today) || (task.until && task.until >= today)))
    .map((task) => Object.assign(task, { wk: Math.max(0, Math.floor((atNoon(task.dd || task.until) - start + WEEK / 14) / WEEK)) }));
}

async function renewNext() {
  const list = due();
  if (!list.length || usedToday() >= PER_DAY) return false;
  localStorage.setItem(KEY, JSON.stringify({ day: isoDay(new Date()), n: usedToday() + 1 }));
  const { plaene } = await askJSON(gardenerPrompt() + question(list), { cache: false, modelTier: 'quick' });
  let renewed = 0;
  for (const plan of Array.isArray(plaene) ? plaene : []) {
    const plant = list[plan.nr - 1];
    // Inzwischen entfernt, schon erneuert oder eine unbrauchbare Antwort: alten Plan lassen
    if (!plant || !plants().includes(plant) || !isOver(plant) || !Array.isArray(plan.aufgaben) || !plan.aufgaben.length) continue;
    setPlan(plant, plan, postponed(plant));
    renewed++;
  }
  if (renewed) {
    savePlants();
    toast('Neue Aufgaben für die nächsten 4 Wochen sind im Plan');
  }
  return renewed > 0;
}

export async function renewCarePlans() {
  if (busy || Date.now() < pausedUntil || document.hidden || !syncReady() || usedToday() >= PER_DAY || !due().length) return;
  busy = true;
  try {
    await syncNow(); // zuerst holen, was ein anderes Gerät schon erneuert hat
    while (await renewNext());
    pausedUntil = Date.now() + RETRY; // eine unbrauchbare Antwort nicht sofort wiederholen
  } catch (e) {
    // kein Netz oder Tageslimit: der alte Plan bleibt, später neuer Versuch
    pausedUntil = Date.now() + RETRY;
  } finally {
    busy = false;
  }
}
