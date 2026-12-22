// Erfolge: Wochensterne mit Stufe, und je Pflanze ein Abzeichen für den fertigen Pflegeplan
import { useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { plants, stars } from '../legacy.js';
import { keyOf } from '../ui/keyOf.js';

// ab so vielen Sternen, Symbol, Name
const LEVELS = [[0, '🌱', 'Gartenneuling'], [3, '🌿', 'Hobbygärtner'], [8, '🌻', 'Gartenprofi'], [16, '🌳', 'Grüner Daumen']];

function Level({ count }) {
  const reached = LEVELS.filter(([from]) => count >= from).length;
  const [, symbol, name] = LEVELS[reached - 1];
  const next = LEVELS[reached]?.[0];
  return (
    <div class="card">
      <b {...tr(`${symbol} ${name}`)} />
      <div {...tr(`⭐ ${count} ${count === 1 ? 'Wochenstern' : 'Wochensterne'}`)} />
      <div class="bar"><i style={{ width: (next ? Math.round(100 * count / next) : 100) + '%' }} /></div>
      <div class="note" {...tr(next ? `Noch ${next - count} bis zur nächsten Stufe.` : 'Höchste Stufe erreicht!')} />
    </div>
  );
}

function progressText({ won, cal2 = [] }) {
  if (won) return 'Pflegeplan komplett geschafft!';
  if (!cal2.length) return 'Der Plan wird noch erstellt.';
  return `${cal2.filter((task) => task.done).length} von ${cal2.length} Aufgaben erledigt`;
}

function Badge({ plant }) {
  const [open, setOpen] = useState(false);
  const tasks = [...(plant.cal2 || []), ...(plant.todos || [])];
  const done = tasks.filter((task) => task.done);
  const todo = tasks.filter((task) => !task.done);
  const toggle = () => setOpen(!open);
  function onKeyDown(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    toggle();
  }
  return (
    <div class={'card badge' + (plant.won ? ' won' : '')} role="button" tabIndex={0} aria-expanded={open} onClick={toggle} onKeyDown={onKeyDown}>
      <b {...tr(`${plant.won ? '🏅' : '🔒'} ${plant.name}`)} />
      <div class="note" {...tr(progressText(plant))} />
      <div class="note" {...tr('👆 Tippen für Details')} />
      {open && (
        <div class="tasks">
          <b {...tr(`✅ Erledigt (${done.length})`)} />
          {done.map((task) => <div key={keyOf(task)}>✅ <span>{task.t}</span></div>)}
          {!done.length && <div class="note" {...tr('Noch nichts erledigt.')} />}
          {todo.length > 0 && <b class="todo" {...tr(`⬜ Noch offen (${todo.length})`)} />}
          {todo.map((task) => <div key={keyOf(task)}>⬜ <span>{task.t}</span></div>)}
        </div>
      )}
    </div>
  );
}

export function Awards() {
  return (
    <>
      <Level count={stars()} />
      <h2 {...tr('🏅 Abzeichen')} />
      {!plants().length && <p class="sub" {...tr('Tragen Sie Pflanzen ein, um Abzeichen zu sammeln.')} />}
      {plants().map((plant) => <Badge key={keyOf(plant)} plant={plant} />)}
    </>
  );
}
