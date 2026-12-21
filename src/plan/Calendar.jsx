// Kalenderblatt: Monat oder eine Woche, mit einem Punkt je Aufgabe
import { tr } from '../i18n.js';
import { DAY, atNoon, isoDay, monday } from '../tasks.js';
import { isFree } from './freeDays.js';
import { WEEKDAYS } from './labels.js';

const MAX_DOTS = 4;

function days(mode, selected, month) {
  const first = monday(mode === 'w' ? atNoon(selected) : month).getTime();
  const list = Array.from({ length: mode === 'w' ? 7 : 42 }, (_, i) => new Date(first + i * DAY));
  // Die sechste Zeile nur zeigen, wenn der Monat bis dorthin reicht
  return list.filter((date, i) => i < 35 || date.getMonth() === month.getMonth());
}

function Day({ date, items, selected, today, outside, onSelect }) {
  const day = isoDay(date);
  const cls = ['dc', day === selected && 'sel', day === today && 'today', outside && 'out', isFree(day) && 'free'];
  return (
    <button class={cls.filter(Boolean).join(' ')} onClick={() => onSelect(day)}>
      <div>{date.getDate()}</div>
      <div class="dd">
        {items.slice(0, MAX_DOTS).map((item, i) => <i key={i} data-pri={item.pri} class={item.task.done ? 'done' : ''} />)}
      </div>
    </button>
  );
}

export function Calendar({ mode, selected, month, today, items, onSelect }) {
  return (
    <div class="pg">
      {WEEKDAYS.map((name) => <div key={name} class="hd" {...tr(name)} />)}
      {days(mode, selected, month).map((date) => (
        <Day key={isoDay(date)} date={date} selected={selected} today={today} onSelect={onSelect}
          outside={mode === 'm' && date.getMonth() !== month.getMonth()} items={items.filter((item) => item.day === isoDay(date))} />
      ))}
    </div>
  );
}
