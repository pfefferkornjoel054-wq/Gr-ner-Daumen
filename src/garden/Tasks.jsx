// Aufgaben zum Abhaken, einzeln oder als aufklappbare Liste
import { tr } from '../i18n.js';
import { HowToButton } from '../howto/HowTo.jsx';
import { saveTasks } from '../legacy.js';
import { shortDate } from '../plan/labels.js';
import { atNoon, WEEK } from '../tasks.js';
import { keyOf } from '../ui/keyOf.js';
import { isOpen, setOpen } from './folds.js';

export function Tick({ text, done, onChange }) {
  return (
    <label class="tick">
      <input type="checkbox" checked={!!done} onChange={(e) => { onChange(e.currentTarget.checked); saveTasks(); }} />
      <span class={done ? 'done' : ''} {...tr(text)} />
    </label>
  );
}
// about: zu welcher Pflanze und wann
export const TaskTick = ({ task, plant, about }) => (
  <>
    <Tick text={task.t} done={task.done} onChange={(done) => { task.done = done; }} />
    <div class="under">
      {about && <span class="note" {...tr(about)} />}
      <HowToButton task={task} plant={plant} />
    </div>
  </>
);

function dueText(task, plant) {
  if (task.dd) return shortDate(atNoon(task.dd));
  return plant.cs ? 'Woche ab ' + shortDate(new Date(atNoon(plant.cs).getTime() + task.wk * WEEK)) : '';
}

// whole: Übersicht für ein ganzes Beet, mit Pflanzennamen und den Aufgaben aus der Foto-Prüfung
export function TaskList({ plants, whole = false, foldKey, redraw }) {
  const rows = plants.flatMap((plant) => [
    ...(whole ? plant.todos || [] : []).map((task) => ({ task, plant, week: -1, due: '' })),
    ...(plant.cal2 || []).map((task) => ({ task, plant, week: task.wk, due: dueText(task, plant) }))
  ]).sort((a, b) => a.week - b.week);
  const open = isOpen(foldKey, !whole);
  const done = rows.filter((row) => row.task.done).length;
  return (
    <div>
      <button class="alt fold" aria-expanded={open} onClick={() => { setOpen(foldKey, !open); redraw(); }}
        {...tr(`📋 Alle Aufgaben (${done} von ${rows.length} erledigt)  ${open ? '▴' : '▾'}`)} />
      {open && !rows.length && <p class="sub" {...tr('Noch keine Aufgaben.')} />}
      {open && rows.map(({ task, plant, due }) => {
        const about = [whole && '🌱 ' + plant.name, due].filter(Boolean).join(' · ');
        return <div key={keyOf(task)}><TaskTick task={task} plant={plant} about={about} /></div>;
      })}
    </div>
  );
}
