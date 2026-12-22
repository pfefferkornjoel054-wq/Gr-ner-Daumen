// Breite Kachel "Diese Woche" mit den zwei wichtigsten Aufgaben zum Abhaken
import { useEffect, useRef } from 'preact/hooks';
import { go, icon, onShow, ownTasks, plants, saveTasks } from '../legacy.js';
import { HowToButton } from '../howto/HowTo.jsx';
import { tr } from '../i18n.js';
import { weekTasks } from '../tasks.js';

const SHOWN = 2;

export function WeekTile() {
  // Abgehakte Aufgaben bleiben durchgestrichen stehen, bis man die Startseite verlässt (falls man sich vertippt hat)
  const justDone = useRef(new Set()).current;
  useEffect(() => onShow((screen) => { if (screen !== 'home') justDone.clear(); }), []);
  const tasks = weekTasks(plants(), ownTasks(), justDone);
  const open = tasks.filter((x) => !x.task.done).length;

  function toggle(task, done) {
    task.done = done;
    justDone.add(task);
    saveTasks();
  }
  function onKeyDown(e) {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    go('woche');
  }

  return (
    <div class="tile t3 gh-week" role="button" tabIndex={0} onClick={() => go('woche')} onKeyDown={onKeyDown}>
      <span class="em" dangerouslySetInnerHTML={{ __html: icon('plan') }} />
      <span {...tr('Diese Woche')} />
      <span class="gh-kbadge">{open || ''}</span>
      <div class="gh-wl" onClick={(e) => e.stopPropagation()}>
        {tasks.slice(0, SHOWN).map(({ task, plant, pri }, i) => (
          <div key={(plant ? plant.name + (plant.at || '') : '') + task.t + i}>
            <label class={'gpl-task' + (task.done ? ' done' : '')} data-pri={pri}>
              <input type="checkbox" checked={!!task.done} onChange={(e) => toggle(task, e.currentTarget.checked)} />
              <span><span>{task.t}</span>{plant && <small>{plant.name}</small>}</span>
              <i class="pd" />
            </label>
            <HowToButton task={task} plant={plant} />
          </div>
        ))}
      </div>
      {!tasks.length && <div class="gh-wdone" {...tr(plants().length ? 'Alles erledigt. Gut gemacht!' : 'Noch keine Aufgaben. Tragen Sie eine Pflanze ein, dann erscheinen sie hier.')} />}
      <div class="gh-wmore" {...tr('Alle Aufgaben →')} />
    </div>
  );
}
