// Fenster, das von unten hereinkommt. Es hängt direkt an der Seite, damit es über jedem Bildschirm liegt.
import { render } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { tr } from '../i18n.js';

// Content bekommt props und zusätzlich close
export function openSheet(title, Content, props) {
  const box = document.createElement('div');
  const close = () => { render(null, box); box.remove(); };
  document.body.append(box);
  render(
    <div class="gpl-ov" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div class="gpl-sheet" role="dialog" aria-modal="true" aria-label={tr(title).children}>
        <div class="gpl-shd">
          <h3 {...tr(title)} />
          <button type="button" class="gpl-x" aria-label="Schließen" onClick={close}>✕</button>
        </div>
        <Content {...props} close={close} />
      </div>
    </div>, box);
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
