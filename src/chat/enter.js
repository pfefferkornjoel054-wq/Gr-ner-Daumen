// Trägt ein, was die KI vorschlägt: Beete, Pflanzen, Aufgaben und Einkäufe.
// Ergebnis ist eine Hinweis-Nachricht für den Chat, mit undo zum Rückgängigmachen.
import { beds, ownTasks, plants, saveGarden } from '../legacy.js';
import { unfoldBed } from '../garden/folds.js';
import { addItem } from '../shop/items.js';
import { isoDay } from '../tasks.js';
import { capitalize, findByName, sameTask } from '../words.js';

const KINDS = ['beete', 'pflanzen', 'aufgaben', 'einkauf'];
export const hasActions = (actions) => !!actions && KINDS.some((k) => (actions[k] || []).length > 0);

const findPlant = (name) => findByName(plants(), name, (p) => p.name);
function remove(list, item) {
  const i = list.indexOf(item);
  if (i > -1) list.splice(i, 1);
}

export function enter(actions) {
  if (!hasActions(actions)) return null;
  const lines = [], known = [], undo = [];
  let shop = false, onList = false;

  function bedFor(name) {
    if (!name) return '';
    const found = findByName(beds(), name);
    if (found) return found;
    const bed = capitalize(name);
    beds().push(bed);
    undo.push(() => remove(beds(), bed));
    lines.push(`🟫 Beet „${bed}“ angelegt`);
    return bed;
  }
  function addShopping(name) {
    const result = addItem(name, 'chat');
    if (result.dup) { known.push(capitalize(name)); onList = true; }
    if (!result.added) return;
    shop = true;
    undo.push(result.undo);
    lines.push(`🛒 „${capitalize(name)}“ auf die Einkaufsliste`);
  }
  function addBed(name) {
    if (findByName(beds(), name)) known.push(capitalize(name));
    else bedFor(name);
  }
  function addPlant({ name, beet }) {
    const found = findPlant(name);
    if (found && (found.bed || !beet)) { known.push(found.name); return; }
    const bed = bedFor(beet);
    if (bed) unfoldBed(bed);
    if (found) {
      found.bed = bed;
      undo.push(() => { found.bed = ''; });
      lines.push(`🌱 „${found.name}“ ins Beet „${bed}“ gelegt`);
      return;
    }
    const plant = { name: capitalize(name), diag: '', todos: [], bed, at: Date.now() };
    plants().push(plant);
    undo.push(() => remove(plants(), plant));
    lines.push(`🌱 Pflanze „${plant.name}“${bed ? ` im Beet „${bed}“` : ''} eingetragen`);
  }
  function addTask({ text, pflanze, datum, prioritaet, aufwand }) {
    const plant = pflanze ? findPlant(pflanze) : undefined;
    const existing = [...ownTasks(), ...(plant ? [plant] : plants()).flatMap((p) => [...(p.todos || []), ...(p.cal2 || [])])];
    if (existing.some((t) => sameTask(t.t, text))) { known.push(text); return; }
    const task = { t: text, pri: prioritaet || 2, eff: aufwand || 2 };
    if (datum) task.dd = task.due = datum;
    let list;
    if (plant) {
      task.done = false;
      list = plant.todos = plant.todos || [];
    } else {
      if (!datum) task.dd = task.due = isoDay(new Date());
      list = ownTasks();
    }
    list.push(task);
    undo.push(() => remove(list, task));
    const when = datum ? ` (bis ${new Date(datum + 'T12:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })})` : '';
    lines.push(`📅 Aufgabe „${text}“${when}${plant ? ` bei „${plant.name}“` : ''}`);
  }

  (actions.einkauf || []).forEach(addShopping);
  (actions.beete || []).forEach(addBed);
  (actions.pflanzen || []).forEach(addPlant);
  (actions.aufgaben || []).forEach(addTask);

  if (!lines.length) return known.length ? { r: 'n', t: 'ℹ️ Das gibt es schon:\n' + known.join(', '), go: false, shop: onList } : null;
  saveGarden();
  if (known.length) lines.push('ℹ️ Schon vorhanden: ' + known.join(', '));
  return {
    r: 'n', t: ['✅ Eingetragen:', ...lines].join('\n'), go: true, shop,
    undo() { undo.reverse().forEach((f) => f()); saveGarden(); }
  };
}
