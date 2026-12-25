// Aufgeklappte Pflanze in der Garten-Liste: Foto, Aufgaben und unter „Mehr“ alles zum Ändern
import { useState } from 'preact/hooks';
import { takePhoto } from '../gallery/photos.js';
import { HowToButton } from '../howto/HowTo.jsx';
import { tr } from '../i18n.js';
import { beds, go, plants, savePlants } from '../legacy.js';
import { nextLevel, PRIORITIES } from '../plan/labels.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { keyOf } from '../ui/keyOf.js';
import { isOpen, moreKey, plantKey, setOpen, tasksKey } from './folds.js';
import { sharePlant } from './share.js';
import { TaskList, TaskTick, Tick } from './Tasks.jsx';

function Todos({ todos, plant }) {
  const done = todos.filter((task) => task.done).length;
  return (
    <>
      {todos.map((task) => <TaskTick key={keyOf(task)} task={task} plant={plant} />)}
      <div class="bar"><i style={{ width: Math.round(100 * done / todos.length) + '%' }} /></div>
      {done === todos.length && <div {...tr('✅ Alles erledigt. Machen Sie in einer Woche ein Kontrollfoto.')} />}
    </>
  );
}

// Pflegeplan aus früheren Versionen: ein Text mit einer Aufgabe je Zeile, Erledigtes steht in plant.cd
function OldCarePlan({ plant }) {
  const lines = plant.cal.split('\n').filter((line) => line.trim());
  return (
    <>
      <b {...tr('📆 Nächste 4 Wochen')} />
      {lines.map((line, i) => {
        const text = line.replace(/^[-•*\s]+/, '');
        return (
          <div key={i}>
            <Tick text={text} done={plant.cd && plant.cd[i]} onChange={(done) => { plant.cd = { ...plant.cd, [i]: done }; }} />
            <HowToButton task={{ t: text }} plant={plant} />
          </div>
        );
      })}
    </>
  );
}

function PhotoButton({ plant }) {
  const [busy, setBusy] = useState(false);
  async function take() {
    await takePhoto(plant, () => setBusy(true));
    setBusy(false);
  }
  return <button class="small alt" disabled={busy} onClick={take} {...tr(busy ? 'Ich speichere und vergleiche …' : '📸 Kontrollfoto')} />;
}

function More({ plant }) {
  const [, priority, dot] = PRIORITIES[(plant.pri || 2) - 1];
  function change(values) {
    Object.assign(plant, values);
    savePlants();
  }
  function remove() {
    plants().splice(plants().indexOf(plant), 1);
    savePlants();
  }
  return (
    <div>
      <select aria-label="Beet" value={plant.bed || ''} onChange={(e) => change({ bed: e.currentTarget.value })}>
        <option value="" {...tr('Kein Beet gewählt')} />
        {beds().map((bed) => <option key={bed} value={bed} {...tr(bed)} />)}
      </select>
      <div class="buttons">
        <PhotoButton plant={plant} />
        <button class="small alt" onClick={() => go('woche')} {...tr('📆 Kalender')} />
        <button class="small alt" onClick={() => change({ pri: nextLevel(plant.pri || 2) })} {...tr(`${dot} Pflanze: ${priority}`)} />
        <button class="small alt" onClick={() => sharePlant(plant)} {...tr('👨‍👩‍👧 Familie')} />
        <ConfirmButton text="Entfernen" ask="Wirklich entfernen?" action={remove} />
      </div>
    </div>
  );
}

export function PlantDetails({ plant, redraw }) {
  const key = moreKey(plant);
  const open = isOpen(key);
  const todos = plant.todos || [];
  return (
    <div class="details">
      {plant.diag && <div {...tr('Problem: ' + plant.diag)} />}
      {plant.img && <img class="photo" src={plant.img} alt={plant.name} />}
      {todos.length > 0 && <Todos todos={todos} plant={plant} />}
      {plant.check && <div class="check">📸 <span {...tr(plant.check)} /></div>}
      {(plant.cal2 || []).length > 0 && <TaskList plants={[plant]} foldKey={tasksKey(plantKey(plant))} redraw={redraw} />}
      {plant.cal
        ? <OldCarePlan plant={plant} />
        : <button class="alt extra gh-pro" onClick={() => go('woche')} {...tr('📆 Kalender öffnen')} />}
      <button class="alt extra" aria-expanded={open} onClick={() => { setOpen(key, !open); redraw(); }} {...tr(open ? 'Weniger ▴' : 'Mehr ▾')} />
      {open && <More plant={plant} />}
    </div>
  );
}
