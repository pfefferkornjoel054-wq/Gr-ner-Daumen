// Plan: Kalender mit allen Aufgaben, darunter die Aufgaben des gewählten Tages
import { useEffect, useRef, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { onShow, ownTasks, plants, reward, saveTasks, useGardenData } from '../legacy.js';
import { DAY, WEEK, atNoon, isoDay, monday } from '../tasks.js';
import { keyOf } from '../ui/keyOf.js';
import { Calendar } from './Calendar.jsx';
import { FreePanel } from './FreePanel.jsx';
import { shortDate } from './labels.js';
import { NewTask } from './NewTask.jsx';
import { distribute, planItems } from './schedule.js';
import { TaskCard } from './TaskCard.jsx';
import { rainyDayCheck } from '../weather/advice.js';
import './plan.css';

const byText = (a, b) => a.task.t.localeCompare(b.task.t);
const SORTS = [
  ['Priorität ↓', (a, b) => b.pri - a.pri], ['Priorität ↑', (a, b) => a.pri - b.pri],
  ['Aufwand ↓', (a, b) => b.eff - a.eff], ['Aufwand ↑', (a, b) => a.eff - b.eff],
  ['A bis Z', byText]
];
const firstOfMonth = (date, offset = 0) => new Date(date.getFullYear(), date.getMonth() + offset, 1, 12);
const allItems = () => planItems(plants(), ownTasks());

function redistribute() {
  distribute(allItems(), rainyDayCheck());
  saveTasks();
}

function rewardWeek() {
  const start = isoDay(monday());
  const end = isoDay(monday().getTime() + 6 * DAY);
  reward(allItems().filter((item) => item.day >= start && item.day <= end).map((item) => item.task));
}

export function Plan() {
  const redraw = useGardenData();
  const today = isoDay(new Date());
  const [mode, setMode] = useState('m'); // m = Monat, w = Woche
  const [view, setView] = useState({ selected: today, month: firstOfMonth(new Date()) });
  const [sort, setSort] = useState(0);
  const [panel, setPanel] = useState(''); // offene Karte: free oder new
  const { justDone, details } = useRef({ justDone: new Set(), details: new Set() }).current;
  const list = useRef(null);
  const { selected, month } = view;

  useEffect(() => onShow((screen) => {
    // Abgehakte überfällige Aufgaben bleiben stehen, bis man den Plan verlässt (falls man sich vertippt hat)
    if (screen !== 'woche-s') { justDone.clear(); return; }
    setPanel('');
    redistribute();
    redraw();
  }), []);
  useEffect(() => { list.current.scrollTop = 0; }, [selected]);

  const select = (day) => setView({ selected: day, month });
  const goTo = (day) => setView({ selected: day, month: firstOfMonth(atNoon(day)) });
  const toggleDetails = (task) => { if (!details.delete(task)) details.add(task); redraw(); };
  const togglePanel = (name) => setPanel(panel === name ? '' : name);

  function turnPage(n) {
    if (mode === 'w') { goTo(isoDay(atNoon(selected).getTime() + n * WEEK)); return; }
    const next = firstOfMonth(month, n);
    const isCurrent = isoDay(firstOfMonth(new Date())) === isoDay(next);
    setView({ selected: isCurrent ? today : isoDay(next), month: next });
  }
  function addTask(task, until) {
    Object.assign(task, { dd: selected, due: selected });
    const flexible = until && until >= selected;
    if (flexible) Object.assign(task, { from: selected, until });
    ownTasks().push(task);
    if (flexible) redistribute();
    else saveTasks();
    setPanel('');
  }
  const actions = {
    tick(task, done) {
      task.done = done;
      justDone.add(task);
      saveTasks();
      rewardWeek();
    },
    change(task, values) {
      Object.assign(task, values);
      saveTasks();
    },
    move({ task, own }, day) {
      if (!day) return;
      Object.assign(task, { dd: day, fix: 1 }, own && { due: day });
      saveTasks();
      goTo(day);
    },
    setUntil({ task, from }, until) {
      if (until && !task.from) task.from = from;
      Object.assign(task, { until, fix: 0 });
      redistribute();
    },
    setAutomatic(task) {
      task.fix = 0;
      redistribute();
    },
    remove(task) {
      ownTasks().splice(ownTasks().indexOf(task), 1);
      saveTasks();
    }
  };

  const items = allItems();
  const [sortName, compare] = SORTS[sort];
  const shown = items
    .filter((item) => item.day === selected || (selected === today && item.day < today && (!item.task.done || justDone.has(item.task))))
    .sort((a, b) => !!a.task.done - !!b.task.done || compare(a, b) || byText(a, b));

  return (
    <div id="plan2">
      <div class="row head">
        <button class="alt" aria-label="Zurückblättern" onClick={() => turnPage(-1)}>‹</button>
        {mode === 'w'
          ? <b {...tr('Woche vom ' + shortDate(monday(atNoon(selected))))} />
          : <b translate={false}>{month.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}</b>}
        <button class="alt" aria-label="Weiterblättern" onClick={() => turnPage(1)}>›</button>
      </div>
      <div class="row views">
        {[['Monat', 'm'], ['Woche', 'w']].map(([name, value]) => (
          <button key={value} class={'alt small mode' + (mode === value ? ' on' : '')} aria-pressed={mode === value} onClick={() => setMode(value)} {...tr(name)} />
        ))}
        <button class="alt small" onClick={() => goTo(today)} {...tr('Heute')} />
        <button class="alt small gh-pro" onClick={() => togglePanel('free')} {...tr('🌴 Frei & Pläne')} />
      </div>
      {panel === 'free' && <FreePanel today={today} items={items} onChange={redistribute} onSkip={saveTasks} />}
      <Calendar mode={mode} selected={selected} month={month} today={today} items={items} onSelect={select} />
      <div id="pn" ref={list}>
        <div class="row">
          <b class="day" translate={false}>{atNoon(selected).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</b>
          <button class="alt small sort gh-pro" onClick={() => setSort((sort + 1) % SORTS.length)} {...tr('⇅ ' + sortName)} />
          <button class="small add" aria-label="Neue Aufgabe" onClick={() => togglePanel('new')}>＋</button>
        </div>
        {panel === 'new' && <NewTask onAdd={addTask} />}
        {!shown.length && <p class="sub" {...tr('An diesem Tag steht nichts an.')} />}
        {shown.map((item) => (
          <TaskCard key={keyOf(item.task)} item={item} today={today} open={details.has(item.task)} onToggleOpen={() => toggleDetails(item.task)} actions={actions} />
        ))}
      </div>
    </div>
  );
}
