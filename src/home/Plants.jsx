// Pflanzen als Bilder und darunter, was die gewählte Pflanze diese Woche braucht
import { useEffect, useRef, useState } from 'preact/hooks';
import { openAddPlant } from '../garden/AddPlant.jsx';
import { plantPicture } from '../garden/looks.js';
import { HowToButton } from '../howto/HowTo.jsx';
import { tr } from '../i18n.js';
import { go, icon, onShow, ownTasks, plants, saveTasks } from '../legacy.js';
import { weekTasks } from '../tasks.js';
import { keyOf } from '../ui/keyOf.js';

const SHOWN = 3;
const OWN = 'eigene'; // Aufgaben, die zu keiner Pflanze gehören

// Pflanzen mit Aufgaben zuerst, die mit der wichtigsten Aufgabe ganz vorne
function groups(tasks) {
  const list = plants().map((plant) => ({ key: keyOf(plant), plant, tasks: tasks.filter((x) => x.plant === plant) }));
  const own = tasks.filter((x) => !x.plant);
  if (own.length) list.push({ key: OWN, tasks: own });
  const rank = ({ tasks: [first] }) => (first ? tasks.indexOf(first) : Infinity);
  return list.sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)));
}
const openCount = (group) => group.tasks.filter((x) => !x.task.done).length;
const title = ({ plant }) => (plant ? { children: plant.name, translate: false } : tr('Eigene Aufgaben'));

function Card({ group, selected, onSelect }) {
  const open = openCount(group);
  return (
    <button type="button" class={'alt gh-pcard' + (selected ? ' on' : '')} aria-pressed={selected} onClick={onSelect}>
      <span class="pic" dangerouslySetInnerHTML={{ __html: group.plant ? plantPicture(group.plant.name, true) : icon('plan') }} />
      <span class="name" {...title(group)} />
      {open ? <small class="due" {...tr(open + ' offen')} /> : <small role="img" aria-label="Alles erledigt">✓</small>}
    </button>
  );
}

function Task({ task, plant, pri, onToggle }) {
  return (
    <div>
      <label class={'gpl-task' + (task.done ? ' done' : '')} data-pri={pri}>
        <input type="checkbox" checked={!!task.done} onChange={(e) => onToggle(e.currentTarget.checked)} />
        <span><span>{task.t}</span></span>
      </label>
      <HowToButton task={task} plant={plant} />
    </div>
  );
}

export function Plants() {
  const [wanted, setWanted] = useState('');
  // Abgehakte Aufgaben bleiben durchgestrichen stehen, bis man die Startseite verlässt (falls man sich vertippt hat)
  const justDone = useRef(new Set()).current;
  useEffect(() => onShow((screen) => { if (screen !== 'home') { justDone.clear(); setWanted(''); } }), []);
  const list = groups(weekTasks(plants(), ownTasks(), justDone));
  if (!list.length) return null;
  const current = list.find((group) => group.key === wanted) || list[0];
  const open = openCount(current);

  function toggle(task, done) {
    task.done = done;
    justDone.add(task);
    setWanted(current.key);
    saveTasks();
  }
  return (
    <>
      <div class="gh-plants">
        {list.map((group) => <Card key={group.key} group={group} selected={group === current} onSelect={() => setWanted(group.key)} />)}
      </div>
      {plants().length > 0 && <button type="button" class="gh-add" onClick={openAddPlant} {...tr('+ Pflanze hinzufügen')} />}
      <section class="gh-week">
        <h2><span {...title(current)} /><span class="gh-kbadge">{open || ''}</span></h2>
        <p class="when" {...tr('Diese Woche')} />
        {current.tasks.slice(0, SHOWN).map((x) => <Task key={keyOf(x.task)} {...x} onToggle={(done) => toggle(x.task, done)} />)}
        {!current.tasks.length && <p class="gh-wdone" {...tr('Alles erledigt. Gut gemacht!')} />}
        <button type="button" class="gh-wmore" onClick={() => go('woche')} {...tr('Alle Aufgaben →')} />
      </section>
    </>
  );
}
