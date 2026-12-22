// Eine Aufgabe des Tages: abhaken, und unter „⋯“ Priorität, Aufwand, Tag und Zeitraum ändern
import { tr } from '../i18n.js';
import { HowToButton } from '../howto/HowTo.jsx';
import { atNoon } from '../tasks.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { taskHint } from '../weather/advice.js';
import { effortText, nextLevel, priorityText, shortDate } from './labels.js';

function Details({ item, actions }) {
  const { task, pri, eff } = item;
  return (
    <div class="row wrap details">
      <button class="alt small gh-pro" onClick={() => actions.change(task, { pri: nextLevel(pri) })} {...tr(priorityText(pri))} />
      <button class="alt small gh-pro" onClick={() => actions.change(task, { eff: nextLevel(eff) })} {...tr(effortText(eff))} />
      <input type="date" aria-label="Tag" value={item.day} onChange={(e) => actions.move(item, e.currentTarget.value)} />
      <div class="note" {...tr('Bis (Zeitraum):')} />
      <input type="date" aria-label="Bis (Zeitraum)" value={task.until || ''} onChange={(e) => actions.setUntil(item, e.currentTarget.value)} />
      {!!task.fix && item.until && <button class="alt small" onClick={() => actions.setAutomatic(task)} {...tr('↺ Automatisch')} />}
      {item.own && <ConfirmButton text="Löschen" action={() => actions.remove(task)} />}
    </div>
  );
}

export function TaskCard({ item, today, open, onToggleOpen, actions }) {
  const { task, plant } = item;
  const hint = taskHint(item);
  const overdue = item.day < today && !task.done;
  return (
    <div class="card task" data-pri={item.pri}>
      <div class="row top">
        <label>
          <input type="checkbox" checked={!!task.done} onChange={(e) => actions.tick(task, e.currentTarget.checked)} />
          <span class={task.done ? 'done' : ''}>{task.t}</span>
        </label>
        <button class="alt small more" aria-label="Aufgabe ändern" aria-expanded={open} onClick={onToggleOpen}>⋯</button>
      </div>
      {item.until && (
        <div class="note">
          <span {...tr(`🕐 Zeitraum: ${shortDate(atNoon(item.from))} bis ${shortDate(atNoon(item.until))}`)} />
          {!!task.fix && <> · <span {...tr('📌 fester Tag')} /></>}
        </div>
      )}
      {(plant || overdue) && (
        <div class="note">
          {plant && <span {...tr('🌱 ' + plant.name)} />}
          {plant && overdue && ' · '}
          {overdue && <span {...tr('⏰ überfällig')} />}
        </div>
      )}
      {hint && <div class="hint" {...tr(hint)} />}
      <HowToButton task={task} plant={plant} />
      {open && <Details item={item} actions={actions} />}
    </div>
  );
}
