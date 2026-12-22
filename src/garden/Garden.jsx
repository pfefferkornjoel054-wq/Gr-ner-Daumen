// Mein Garten: als Liste oder als Plan von Garten und Wohnung
import { useEffect, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { onShow, useGardenData } from '../legacy.js';
import { plantKey, sectionKey, setOpen, unfoldBed } from './folds.js';
import { List } from './List.jsx';
import { PlanMap } from './Map.jsx';
import './garden.css';

const VIEWS = [['liste', 'Liste'], ['garten', 'Garten'], ['wohnung', 'Wohnung']];
const savedView = () => localStorage.getItem('gview') || 'liste';
export const saveView = (view) => localStorage.setItem('gview', view); // gilt ab dem nächsten Öffnen

export function Garden() {
  const redraw = useGardenData();
  const [view, setView] = useState(savedView);
  const [visible, setVisible] = useState(false);
  const [focus, setFocus] = useState(null); // Pflanze, deren Details gerade gewünscht sind
  useEffect(() => onShow((screen) => {
    setVisible(screen === 'garten-s');
    setFocus(null);
    if (screen === 'garten-s') setView(savedView());
  }), []);

  function change(next, plant = null) {
    saveView(next);
    setFocus(plant);
    setView(next);
  }
  function showDetails(plant) {
    for (const id of ['out', 'in']) setOpen(sectionKey(id), true);
    unfoldBed(plant.bed);
    setOpen(plantKey(plant), true);
    change('liste', plant);
  }
  return (
    <>
      <div class="seg gpl-seg">
        {VIEWS.map(([id, name]) => <button key={id} type="button" class={'alt' + (view === id ? ' on' : '')} aria-pressed={view === id} onClick={() => change(id)} {...tr(name)} />)}
      </div>
      {/* Der Plan zeichnet viel, deshalb nur, wenn man ihn sieht */}
      {visible && (view === 'liste'
        ? <List focus={focus} redraw={redraw} />
        : <PlanMap key={view} scene={view === 'wohnung' ? 'in' : 'out'} onDetails={showDetails} />)}
    </>
  );
}
