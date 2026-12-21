// Fenster im Plan: Name eingeben, Gegenstand, Pflanze oder Plangröße wählen
import { useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { INDOOR, isBedKind, OUTDOOR } from './catalog.js';
import { clamp } from './geometry.js';
import { map, resizeMap } from './map.js';
import { INDOOR_PLANTS, OUTDOOR_PLANTS } from './names.js';
import { objectArt } from './objectArt.js';
import { PlantPreview } from './PlantPreview.jsx';
import { Chips, openSheet, TextInput } from './Sheet.jsx';

function NameForm({ chips, initial, onDone, close }) {
  const [name, setName] = useState(initial);
  function done(value) {
    if (!value.trim()) return;
    close();
    onDone(value);
  }
  return (
    <>
      {chips.length > 0 && <Chips names={chips} onPick={done} />}
      <TextInput value={name} placeholder="Name" onChange={setName} onEnter={() => done(name)} />
      <button onClick={() => done(name)} {...tr('Übernehmen')} />
    </>
  );
}
export const askName = (title, onDone, { chips = [], initial = '' } = {}) => openSheet(title, NameForm, { chips, initial, onDone });

function thumbnail(kind, w, h) {
  const size = Math.max(w, h);
  const art = isBedKind(kind)
    ? `<rect width="${w}" height="${h}" rx=".12" fill="#8a6a4a"/><rect x=".12" y=".12" width="${w - 0.24}" height="${h - 0.24}" fill="#6b4a32"/>`
    : objectArt(kind, w, h, 7);
  return `<svg viewBox="${-size * 0.1} ${-size * 0.1} ${size * 1.2} ${size * 1.2}"><g transform="translate(${(size - w) / 2} ${(size - h) / 2})">${art}</g></svg>`;
}
function ObjectPicker({ objects, onPick, close }) {
  return (
    <div class="gpl-pick">
      {objects.map(([kind, name, w, h]) => (
        <button key={kind} type="button" class="gpl-pk" onClick={() => { close(); onPick(kind); }}>
          <span class="art" dangerouslySetInnerHTML={{ __html: thumbnail(kind, w, h) }} />
          <span {...tr(name)} />
        </button>
      ))}
    </div>
  );
}
export const pickObject = (scene, onPick) => openSheet(scene === 'in' ? 'Welches Möbelstück?' : 'Was soll in den Garten?', ObjectPicker, { objects: scene === 'in' ? INDOOR : OUTDOOR, onPick });

function PlantPicker({ indoor, onPick, close }) {
  const [text, setText] = useState('');
  const name = text.trim();
  function done() {
    if (!name) return;
    close();
    onPick(name);
  }
  return (
    <>
      <PlantPreview name={name} pot={indoor} />
      <div class="note" {...tr(name && `So sieht ${name} bei Ihnen aus.`)} />
      <TextInput value={text} placeholder={indoor ? 'z. B. Monstera, Orchidee, Kaktus' : 'z. B. Tomate, Rose, Apfelbaum'} onChange={setText} onEnter={done} />
      <Chips names={indoor ? INDOOR_PLANTS : OUTDOOR_PLANTS} onPick={setText} />
      <button disabled={!name} onClick={done} {...tr('Platzieren')} />
    </>
  );
}
export const pickPlant = (scene, onPick) => openSheet('Welche Pflanze?', PlantPicker, { indoor: scene === 'in', onPick });

function SizeForm({ scene, onDone, close }) {
  const { W, H } = map[scene];
  const [size, setSize] = useState({ W, H });
  const meters = (value, old) => clamp(Math.round(+value || old), 4, 60);
  function done() {
    resizeMap(scene, meters(size.W, W), meters(size.H, H));
    close();
    onDone();
  }
  return (
    <>
      <p class="note" {...tr(scene === 'in' ? 'Wie groß ist Ihre Wohnung ungefähr?' : 'Wie groß ist Ihr Garten ungefähr?')} />
      <div class="gpl-size">
        {[['W', 'Breite'], ['H', 'Länge']].map(([key, name]) => (
          <label key={key}>
            <span {...tr(name)} />
            <input type="number" inputMode="numeric" min="4" max="60" step="1" value={size[key]} onInput={(e) => setSize({ ...size, [key]: e.currentTarget.value })} />
          </label>
        ))}
      </div>
      <button onClick={done} {...tr('Übernehmen')} />
    </>
  );
}
export const askSize = (scene, onDone) => openSheet('Plangröße in Metern', SizeForm, { scene, onDone });
