// Formular für eine eigene Aufgabe am gewählten Tag
import { useRef } from 'preact/hooks';
import { tr } from '../i18n.js';
import { EFFORTS, PRIORITIES } from './labels.js';

export function NewTask({ onAdd }) {
  const text = useRef(null), pri = useRef(null), eff = useRef(null), until = useRef(null);
  function submit() {
    const t = text.current.value.trim();
    if (t) onAdd({ t, pri: +pri.current.value, eff: +eff.current.value }, until.current.value);
  }
  const options = (label, levels) => levels.map(([value, name]) => <option key={value} value={value} selected={value === 2} {...tr(`${label}: ${name}`)} />);
  return (
    <div class="card new-task">
      <input ref={text} type="text" placeholder="Aufgabe, z. B. Neues Beet bauen" />
      <div class="row">
        <select ref={pri} class="gh-pro" aria-label="Priorität">{options('Priorität', PRIORITIES)}</select>
        <select ref={eff} class="gh-pro" aria-label="Aufwand">{options('Aufwand', EFFORTS)}</select>
      </div>
      <div class="note gh-pro" {...tr('Bis wann? (freiwillig, dann wählt die App den besten Tag im Zeitraum)')} />
      <input ref={until} type="date" class="gh-pro" aria-label="Bis wann?" />
      <button class="submit" onClick={submit} {...tr('Hinzufügen')} />
    </div>
  );
}
