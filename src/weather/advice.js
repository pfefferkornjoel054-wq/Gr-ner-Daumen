// Was das Wetter für den Garten bedeutet: Hinweise für die Startseite und für einzelne Aufgaben
import { isRoom } from '../garden/rooms.js';
import { DAY, atNoon, isoDay } from '../tasks.js';
import { forecast, hoursAhead } from './forecast.js';

const RAIN = 5; // mm am Tag, ab denen man nicht gießen muss
const FROST = 2; // bei 2 Grad in der Luft kann es am Boden schon frieren
const FROZEN = 2; // Tageshöchstwert, bis zu dem man draußen nicht gießt; Niederschlag kann dann Schnee sein
const HOT = 30;

// Aufgaben stehen in der Sprache der App da
const WATER = /gie(ß|ss)|wässer|\bwater(ing)?\b|arros|annaffi|innaffi|irriga|\bsula/i;
const NOT_WATER = /düng|gießkanne|fertili[sz]|engrais|fertilizz|concim|gübre/i;
const PLANT_OUT = /auspflanz|aussä|ins freie|ins beet|plant out|\bsow\b|\bsemer\b|\bsemina/i;
const UNDER_ROOF = /gewächshaus|glashaus|balkon|terrasse|wintergarten|loggia|fenster|greenhouse|balcon|serre|serra|terrace|terrazza|sera\b|teras/i;

export const isWatering = (text) => WATER.test(text) && !NOT_WATER.test(text);

// Je Hinweis: [Zeichen, ganzer Text, Kurzfassung für die kleine Wetterzeile]
export function weatherAdvice() {
  const days = forecast().slice(0, 3);
  if (!days.length) return [];
  const [today, tomorrow] = days;
  const out = [];
  const morning = new Date(); // morgen um 9 Uhr
  morning.setDate(morning.getDate() + 1);
  morning.setHours(9, 0, 0, 0);
  const night = Math.min(...hoursAhead().filter((x) => new Date(x.t) < morning).map((x) => x.min));
  if (days.every((x) => x.max <= FROZEN)) out.push(['❄️', 'Es bleibt frostig. Lassen Sie empfindliche Pflanzen im Haus und gießen Sie draußen nur an frostfreien Tagen.', 'Dauerfrost']);
  else if (night <= FROST) out.push(['❄️', 'Bis morgen früh kann es Frost geben. Stellen Sie empfindliche Töpfe ins Haus und decken Sie zarte Pflanzen ab.', 'Frost möglich']);
  else if (days.some((x) => x.min <= FROST)) out.push(['❄️', 'In den nächsten Tagen kann es Frost geben. Halten Sie Vlies für empfindliche Pflanzen bereit.', 'Frost möglich']);
  const hot = [today, tomorrow].some((x) => x && x.max >= HOT);
  if (hot) out.push(['☀️', 'Es wird heiß. Gießen Sie früh am Morgen, Töpfe jeden Tag.', 'Es wird heiß']);
  if (today.rain >= RAIN && today.max > FROZEN) out.push(['🌧️', 'Heute regnet es. Draußen müssen Sie nicht gießen.', 'Heute Regen']);
  else if (tomorrow && tomorrow.rain >= RAIN && tomorrow.max > FROZEN && !hot) out.push(['🌧️', 'Morgen regnet es. Draußen müssen Sie heute nicht gießen.', 'Morgen Regen']);
  return out;
}

// Regen am Tag selbst, am Tag davor oder (wenn es nicht heiß ist) am Tag danach
function isWet(days, day) {
  const at = (n) => days.find((x) => x.day === isoDay(atNoon(day).getTime() + n * DAY));
  const rains = (x) => !!x && x.rain >= RAIN && x.max > FROZEN;
  const own = at(0);
  return !!own && (rains(own) || rains(at(-1)) || (rains(at(1)) && own.max < HOT));
}

const isOutside = (plant) => !plant || !isRoom(plant.bed);
const getsRain = (plant) => isOutside(plant) && !(plant && UNDER_ROOF.test(plant.bed || ''));

// Für distribute(): Gießen möglichst nicht auf nasse Tage legen
export function rainyDayCheck() {
  const days = forecast();
  return ({ task, plant }, day) => getsRain(plant) && isWatering(task.t) && isWet(days, day);
}

// Hinweis zu einer Aufgabe an ihrem Tag, oder ''
export function taskHint({ task, plant, day }) {
  if (task.done || !isOutside(plant)) return '';
  const days = forecast();
  const weather = days.find((x) => x.day === (days[0] && day < days[0].day ? days[0].day : day)); // Überfälliges zählt für heute
  if (!weather) return '';
  if (isWatering(task.t)) {
    if (weather.max <= FROZEN) return '❄️ Frost: Draußen jetzt nicht gießen.';
    if (getsRain(plant) && isWet(days, weather.day)) return '🌧️ Regen: Draußen müssen Sie wohl nicht gießen.';
    if (weather.max >= HOT) return '☀️ Heiß: Gießen Sie früh am Morgen und reichlich.';
  }
  if (PLANT_OUT.test(task.t) && weather.min <= FROST) return '❄️ Frostgefahr: Warten Sie damit lieber noch.';
  return '';
}
