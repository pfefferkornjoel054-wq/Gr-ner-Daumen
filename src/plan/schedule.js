// Alle Aufgaben mit ihrem Tag im Kalender, und das Verteilen auf die Tage
import { DAY, WEEK, atNoon, isoDay } from '../tasks.js';
import { isFree } from './freeDays.js';

const MAX_DAYS = 62; // so weit voraus wird höchstens verteilt
const WEEKDAY_ORDER = [1, 4, 2, 5, 0, 3, 6]; // Tage, auf die Aufgaben derselben Pflegewoche der Reihe nach fallen
const plusDays = (day, n) => isoDay(atNoon(day).getTime() + n * DAY);

// Ergebnis je Aufgabe: day = Tag im Kalender, from/until = Zeitraum (until leer: fester Tag)
export function planItems(plants, own) {
  const today = isoDay(new Date());
  const items = [];
  function add(task, plant, start, day, until) {
    items.push({
      task, plant, own: !plant, pri: task.pri || (plant && plant.pri) || 2, eff: task.eff || 2,
      day: task.dd || day, from: task.from || start, until: task.until || until
    });
  }
  for (const task of own) add(task, null, task.dd || task.due || today, task.due || today, '');
  for (const plant of plants) {
    const planted = isoDay(plant.at || Date.now());
    for (const task of plant.todos || []) add(task, plant, task.dd || task.due || planted, task.due || planted, '');
    const perWeek = {};
    for (const task of plant.cal2 || []) {
      const n = perWeek[task.wk] = (perWeek[task.wk] ?? -1) + 1;
      const monday = isoDay(atNoon(plant.cs).getTime() + task.wk * WEEK);
      add(task, plant, monday, plusDays(monday, WEEKDAY_ORDER[n % 7]), plusDays(monday, 6));
    }
  }
  return items;
}

// Legt Aufgaben mit Zeitraum auf den Tag mit der wenigsten Arbeit, möglichst nicht auf freie Tage
// avoid(item, day): Tage, die für eine Aufgabe ungünstig sind (z. B. Gießen bei Regen)
export function distribute(items, avoid = () => false) {
  const today = isoDay(new Date());
  const load = {};
  const flexible = [];
  for (const item of items) {
    if (item.task.done) continue;
    if (item.until && !item.task.fix && item.until >= today) flexible.push(item);
    else load[item.day] = (load[item.day] || 0) + item.eff;
  }
  const span = (item) => atNoon(item.until) - atNoon(item.from);
  flexible.sort((a, b) => span(a) - span(b) || b.pri - a.pri);
  for (const item of flexible) {
    let days = [];
    for (let day = item.from > today ? item.from : today; day <= item.until && days.length < MAX_DAYS; day = plusDays(day, 1)) days.push(day);
    if (!days.length) days = [item.until];
    const working = days.filter((day) => !isFree(day));
    if (working.length) days = working;
    const suitable = days.filter((day) => !avoid(item, day));
    if (suitable.length) days = suitable;
    const best = days.reduce((a, b) => ((load[b] || 0) < (load[a] || 0) ? b : a));
    item.task.dd = best;
    load[best] = (load[best] || 0) + item.eff;
  }
}

// Eine Woche des Pflegeplans auslassen: die späteren Wochen rücken vor
export function skipWeek(plant, week) {
  plant.cal2 = plant.cal2.filter((task) => task.wk !== week);
  for (const task of plant.cal2) {
    if (task.wk <= week) continue;
    task.wk--;
    if (task.dd) task.dd = plusDays(task.dd, -7);
  }
}
