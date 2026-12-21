// „Frei & Pläne“: freie Tage, Aufwand schätzen lassen, Wochen im Pflegeplan überspringen (nur Profi-Bedienung)
import { useRef, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { askJSON, plants } from '../legacy.js';
import { WEEK, atNoon } from '../tasks.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { keyOf } from '../ui/keyOf.js';
import { freeDays, toggleDate, toggleWeekday } from './freeDays.js';
import { WEEKDAYS, shortDate } from './labels.js';
import { skipWeek } from './schedule.js';

const MAX_ESTIMATES = 30;

// Setzt den Aufwand bei allen offenen Aufgaben, die noch keinen haben
async function estimate(items) {
  const part = items.slice(0, MAX_ESTIMATES);
  const levels = await askJSON('Schätze den Zeitaufwand dieser Gartenaufgaben: 1 = bis 15 Minuten, 2 = bis 1 Stunde, 3 = länger. Antworte NUR mit einem JSON-Array mit je einer Zahl pro Aufgabe, in gleicher Reihenfolge: ' + JSON.stringify(part.map((item) => item.task.t)));
  part.forEach((item, i) => {
    const level = Math.round(+levels[i]);
    if (level >= 1 && level <= 3) item.task.eff = level;
  });
}

function EstimateButton({ items, onChange }) {
  const [status, setStatus] = useState('');
  async function onClick() {
    const missing = items.filter((item) => !item.task.done && !item.task.eff);
    if (!missing.length) { setStatus('Alle Aufgaben haben schon einen Aufwand.'); return; }
    setStatus('Ich schätze …');
    try {
      await estimate(missing);
      setStatus('');
      onChange();
    } catch (e) {
      setStatus('Das klappt hier gerade nicht.');
    }
  }
  return <button class="alt small estimate" onClick={onClick} {...tr(status || '⏱ Dauer der Aufgaben von der KI schätzen lassen')} />;
}

function FreeDays({ today, items, onChange }) {
  const input = useRef(null);
  function addDate() {
    const day = input.current.value;
    if (!day || freeDays.d.includes(day)) return;
    toggleDate(day);
    input.current.value = '';
    onChange();
  }
  return (
    <div class="freedays">
      <b {...tr('🌴 Freie Tage')} />
      <div class="note" {...tr('Tippen Sie die Wochentage an, an denen Sie nichts tun möchten. Die Aufgaben werden dann auf die anderen Tage verteilt.')} />
      <div class="row wrap">
        {WEEKDAYS.map((name, i) => {
          const weekday = (i + 1) % 7;
          const on = freeDays.w.includes(weekday);
          return <button key={name} class={'alt small' + (on ? ' on' : '')} aria-pressed={on} onClick={() => { toggleWeekday(weekday); onChange(); }} {...tr(name)} />;
        })}
      </div>
      <div class="row">
        <input ref={input} type="date" aria-label="Freier Tag" />
        <button class="alt small" onClick={addDate} {...tr('＋ Freier Tag')} />
      </div>
      <EstimateButton items={items} onChange={onChange} />
      {freeDays.d.filter((day) => day >= today).sort().map((day) => (
        <button key={day} class="alt small date" translate={false} onClick={() => { toggleDate(day); onChange(); }}>
          ✕ {atNoon(day).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}
        </button>
      ))}
    </div>
  );
}

function SkipWeeks({ plant, onSkip }) {
  const start = atNoon(plant.cs).getTime();
  return (
    <>
      <b {...tr(plant.name)} />
      <div class="row wrap">
        {[0, 1, 2, 3].map((week) => (
          <ConfirmButton key={week} text={'⏭ ' + shortDate(new Date(start + week * WEEK))} action={() => { skipWeek(plant, week); onSkip(); }} />
        ))}
      </div>
    </>
  );
}

export function FreePanel({ today, items, onChange, onSkip }) {
  const planned = plants().filter((plant) => plant.cal2);
  return (
    <div class="card free-panel">
      <FreeDays today={today} items={items} onChange={onChange} />
      <div class="note" {...tr(planned.length ? 'Woche überspringen: Die späteren Wochen rücken vor. Praktisch, wenn Sie die Pflanze schon länger haben.' : 'Noch keine Pflegepläne vorhanden.')} />
      {planned.map((plant) => <SkipWeeks key={keyOf(plant)} plant={plant} onSkip={onSkip} />)}
    </div>
  );
}
