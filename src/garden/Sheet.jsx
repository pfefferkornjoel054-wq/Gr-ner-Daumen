// Fenster, das von unten hereinkommt. Es hängt direkt an der Seite, damit es über jedem Bildschirm liegt.
import { render } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { tr } from '../i18n.js';

// Content bekommt props und zusätzlich close
export function openSheet(title, Content, props) {
  const box = document.createElement('div');
  const before = document.activeElement; // dorthin kehrt die Tastatur nach dem Schließen zurück
  const close = () => {
    render(null, box);
    box.remove();
    // Erst danach, sonst drückt dieselbe Eingabetaste gleich wieder den Knopf, der das Fenster geöffnet hat
    setTimeout(() => { if (before?.isConnected && document.activeElement === document.body) before.focus({ preventScroll: true }); });
  };
  // Escape schließt, Tab bleibt im Fenster
  box.onkeydown = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    if (e.key !== 'Tab') return;
    const items = [...box.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter((x) => !x.disabled && x.offsetParent);
    const edge = e.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement !== edge && box.contains(document.activeElement) && document.activeElement !== sheet()) return;
    e.preventDefault();
    (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
  };
  const sheet = () => box.querySelector('.gpl-sheet');
  document.body.append(box);
  render(
    <div class="gpl-ov" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div class="gpl-sheet" role="dialog" tabIndex={-1} aria-modal="true" aria-label={tr(title).children}>
        <div class="gpl-shd">
          <h3 {...tr(title)} />
          <button type="button" class="gpl-x" aria-label="Schließen" onClick={close}>✕</button>
        </div>
        <Content {...props} close={close} />
      </div>
    </div>, box);
  sheet().focus({ preventScroll: true });
}

export function Chips({ names, onPick }) {
  return (
    <div class="gpl-chips">
      {names.map((name) => <button key={name} type="button" class="gpl-chip txt" onClick={() => onPick(name)} {...tr(name)} />)}
    </div>
  );
}

// Eingabefeld, in das man gleich schreiben kann
export function TextInput({ value, placeholder, onChange, onEnter }) {
  const input = useRef(null);
  useEffect(() => {
    const timer = setTimeout(() => input.current.focus(), 60); // erst wenn das Fenster steht
    return () => clearTimeout(timer);
  }, []);
  return (
    <input ref={input} type="text" value={value} placeholder={tr(placeholder).children}
      onInput={(e) => onChange(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter') onEnter(); }} />
  );
}
