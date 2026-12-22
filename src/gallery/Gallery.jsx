// Galerie mit zwei Reitern: Fotos je Pflanze und Erfolge
import { useEffect, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { go, onShow, plants, useGardenData } from '../legacy.js';
import { keyOf } from '../ui/keyOf.js';
import { Awards } from './Awards.jsx';
import { Photos } from './Photos.jsx';
import './gallery.css';

const TABS = [['fotos', '📸 Fotos'], ['erfolge', '🏆 Erfolge']];

function PhotoTab() {
  const [chosen, choose] = useState(null);
  const all = plants();
  if (!all.length) return <p class="sub" {...tr('Noch keine Pflanzen. Tragen Sie zuerst eine Pflanze ein.')} />;
  const plant = all.includes(chosen) ? chosen : all[0];
  return (
    <>
      <div class="seg">
        {all.map((p) => <button key={keyOf(p)} class={'alt' + (p === plant ? ' on' : '')} onClick={() => choose(p)} {...tr(p.name)} />)}
      </div>
      <Photos key={keyOf(plant)} plant={plant} />
    </>
  );
}

export function Gallery() {
  const redraw = useGardenData();
  const [tab, setTab] = useState('fotos');
  const [open, setOpen] = useState(false);
  useEffect(() => onShow((screen) => {
    setOpen(screen === 'gal-s');
    if (screen === 'gal-s') { setTab('fotos'); redraw(); }
  }), []);
  return (
    <>
      <button class="back" onClick={() => go('start')} {...tr('← Zurück')} />
      <h2 {...tr('🖼 Galerie')} />
      <div class="seg">
        {TABS.map(([id, name]) => <button key={id} class={'alt' + (tab === id ? ' on' : '')} onClick={() => setTab(id)} {...tr(name)} />)}
      </div>
      {/* Bilder erst laden, wenn die Galerie offen ist */}
      {open && (tab === 'fotos' ? <PhotoTab /> : <Awards />)}
    </>
  );
}
