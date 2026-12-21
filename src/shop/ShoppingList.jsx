// Einkaufszettel: sieht aus wie ein Zettel mit Linien, Erledigtes wird mit dem Stift durchgestrichen
import { useEffect, useRef } from 'preact/hooks';
import { onShow, shopping, toast, useGardenData } from '../legacy.js';
import { tr } from '../i18n.js';
import { useConfirm } from '../ui/useConfirm.js';
import { addItem, asText, clearFresh, isFresh, removeDone, removeItem, toggleItem } from './items.js';
import './shop.css';

const IDEAS = ['Blumenerde', 'Dünger', 'Saatgut', 'Schneckenkorn', 'Handschuhe', 'Mulch'];
const SOURCES = { chat: '💬 aus dem Chat', foto: '📷 aus dem Foto-Check' };
const MIN_LINES = 5; // so viele Zeilen hat der Zettel mindestens

// Einträge haben keine eigene Nummer; Preact braucht aber je Eintrag einen festen Schlüssel
const keys = new WeakMap();
let nextKey = 0;
function keyOf(item) {
  if (!keys.has(item)) keys.set(item, ++nextKey);
  return keys.get(item);
}

function write(text) {
  const result = addItem(text);
  if (result.dup) toast('Steht schon auf dem Zettel');
  return result.added || result.dup;
}

function share() {
  const text = asText(shopping());
  const byHand = () => window.prompt('Text zum Kopieren:', text);
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Zettel kopiert ✔'), byHand);
  else byHand();
}

function Row({ item }) {
  const [asking, onDelete] = useConfirm(() => removeItem(item), 3000);
  function onKeyDown(e) {
    if (e.target !== e.currentTarget || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    toggleItem(item);
  }
  return (
    <div class={'zrow' + (item.done ? ' done' : '') + (isFresh(item) ? ' new' : '')} role="checkbox" aria-checked={item.done ? 'true' : 'false'}
      tabIndex={0} onClick={() => toggleItem(item)} onKeyDown={onKeyDown}>
      <span class="zbox" />
      <div class="ztxt">
        <span translate={false}>{item.t}</span>
        {SOURCES[item.src] && <small class="zsrc" {...tr(SOURCES[item.src])} />}
      </div>
      <button type="button" class={'zdel' + (asking ? ' ask' : '')} aria-label="Von der Liste entfernen"
        onClick={(e) => { e.stopPropagation(); onDelete(); }} {...tr(asking ? 'weg?' : '✕')} />
    </div>
  );
}

function NewRow({ empty }) {
  const input = useRef(null);
  function submit() {
    if (!write(input.current.value)) return;
    input.current.value = '';
    input.current.focus({ preventScroll: true });
  }
  return (
    <div class="zadd">
      <span class="zbox" />
      <input ref={input} type="text" maxLength={60} enterkeyhint="done" autocomplete="off" aria-label="Neuen Eintrag aufschreiben"
        placeholder={empty ? 'Was brauchen Sie? …' : 'Noch etwas aufschreiben …'}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} />
      <button type="button" aria-label="Aufschreiben" onClick={submit}>✏️</button>
    </div>
  );
}

function Progress({ total, open }) {
  const text = !open ? '🎉 Alles besorgt!' : open + (open === 1 ? ' Sache fehlt noch' : ' Sachen fehlen noch');
  return (
    <>
      <div class="zfoot" {...tr(text)} />
      <div class="zbar"><i style={{ width: Math.round(100 * (total - open) / total) + '%' }} /></div>
    </>
  );
}

function RemoveDone() {
  const [asking, onTap] = useConfirm(removeDone, 3500);
  return <button class="alt" onClick={onTap} {...tr(asking ? 'Wirklich entfernen?' : '🧹 Erledigtes abreißen')} />;
}

export function ShoppingList() {
  const redraw = useGardenData();
  useEffect(() => onShow((screen) => { if (screen === 'shop-s') redraw(); else clearFresh(); }), []);
  const items = shopping();
  const open = items.filter((item) => !item.done).length;

  return (
    <>
      <div class="zwrap">
        <div class="ztape" />
        <div class="zpaper">
          <div class="zhead">
            <h1 {...tr('Einkaufszettel')} />
            <small translate={false}>{new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</small>
          </div>
          {items.map((item) => <Row key={keyOf(item)} item={item} />)}
          <NewRow key="new" empty={!items.length} />
          {Array.from({ length: Math.max(0, MIN_LINES - items.length) }, (_, i) => <div key={'blank' + i} class="zblank" />)}
          {items.length > 0 && <Progress total={items.length} open={open} />}
        </div>
      </div>
      <div class="zsec" {...tr('Zum Aufschreiben antippen')} />
      <div class="znotes">
        {IDEAS.map((name) => <button key={name} type="button" class="znote" onClick={() => write(name)} {...tr(name)} />)}
      </div>
      {items.length > 0 && (
        <div class="zacts">
          <button class="alt" onClick={share} {...tr('📤 Zettel teilen')} />
          {open < items.length && <RemoveDone />}
        </div>
      )}
    </>
  );
}
