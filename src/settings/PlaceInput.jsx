// Ortseingabe mit Vorschlägen, wie bei Karten-Apps
import { useEffect, useRef, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import './place.css';

const MIN_LETTERS = 2;

async function findPlaces(query, signal) {
  try {
    const res = await fetch(`/api/places?q=${encodeURIComponent(query)}&lang=${encodeURIComponent(localStorage.getItem('gl') || 'de')}`, { signal });
    return (await res.json()).items || [];
  } catch (e) {
    return []; // ohne Netz: die eigene Eingabe lässt sich trotzdem übernehmen
  }
}

export function PlaceInput({ value, onPick }) {
  const [text, setText] = useState(value || '');
  const [found, setFound] = useState(null); // null: Liste zu, sonst { query, items }
  const [active, setActive] = useState(-1);
  const input = useRef(null);
  const picked = useRef(value || '');
  const search = useRef({ timer: 0, ctl: null }).current;

  function cancel() {
    clearTimeout(search.timer);
    if (search.ctl) search.ctl.abort();
  }
  useEffect(() => cancel, []);
  useEffect(() => { picked.current = value || ''; setText(value || ''); }, [value]);

  function close() { cancel(); setFound(null); setActive(-1); }
  function pick(place) {
    close();
    setText(place);
    if (place === picked.current) return;
    picked.current = place;
    onPick(place);
  }
  function onInput(e) {
    setText(e.currentTarget.value);
    const query = e.currentTarget.value.trim();
    cancel();
    if (query.length < MIN_LETTERS) { close(); return; }
    search.timer = setTimeout(async () => {
      const ctl = search.ctl = new AbortController();
      const items = await findPlaces(query, ctl.signal);
      if (ctl.signal.aborted || document.activeElement !== input.current) return;
      setFound({ query, items });
      setActive(-1);
    }, 250);
  }
  function onKeyDown(e) {
    const items = found ? found.items : [];
    if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); setActive(Math.min(active + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); setActive(Math.max(active - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(items[active] ? items[active].label : text.trim()); }
    else if (e.key === 'Escape') close();
  }
  function clear() {
    pick('');
    input.current.focus();
  }
  // Schon beim Antippen auswählen, bevor das Feld den Fokus verliert
  const choose = (place) => (e) => { e.preventDefault(); pick(place); };

  return (
    <div>
      <div class="regw">
        <input ref={input} class="regi" type="text" value={text} placeholder="Ort oder Region, z. B. Dornbirn" autocomplete="off" autocapitalize="words"
          role="combobox" aria-expanded={found ? 'true' : 'false'} onInput={onInput} onKeyDown={onKeyDown} onBlur={() => pick(text.trim())} />
        {text && <button class="regx" type="button" aria-label="Eingabe löschen" onClick={clear}>✕</button>}
        {found && (
          <div class="regl" role="listbox">
            {found.items.map((place, i) => (
              <button key={place.label} type="button" role="option" translate={false} class={i === active ? 'on' : ''} onPointerDown={choose(place.label)}>
                {place.main}{place.sub && <small>{place.sub}</small>}
              </button>
            ))}
            {!found.items.length && <p class="note" {...tr('Keine Vorschläge gefunden. Sie können Ihre Eingabe auch so übernehmen.')} />}
            {!found.items.length && <button type="button" onPointerDown={choose(found.query)}><span {...tr('Übernehmen')} />: <span translate={false}>{found.query}</span></button>}
          </div>
        )}
      </div>
      <p class="note" {...tr('Tippen Sie die ersten Buchstaben ein und wählen Sie einen Vorschlag. Ortssuche: © OpenStreetMap-Mitwirkende')} />
    </div>
  );
}
