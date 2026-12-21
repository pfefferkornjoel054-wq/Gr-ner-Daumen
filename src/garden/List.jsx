// Garten als Liste: Beete und Räume zum Aufklappen, darin die Pflanzen
import { tr } from '../i18n.js';
import { beds, plants } from '../legacy.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { keyOf } from '../ui/keyOf.js';
import { openAddPlant } from './AddPlant.jsx';
import { removeArea } from './areas.js';
import { bedKey, isOpen, setOpen, tasksKey } from './folds.js';
import { PlantCard } from './PlantCard.jsx';
import { isRoom, lightOf } from './rooms.js';
import { TaskList } from './Tasks.jsx';

function Bed({ bed, redraw }) {
  const members = plants().filter((plant) => (plant.bed || '') === bed);
  const open = isOpen(bedKey(bed));
  const room = isRoom(bed);
  const light = lightOf(bed);
  if (!bed && !members.length) return null;
  return (
    <>
      <button class="alt bed" aria-expanded={open} onClick={() => { setOpen(bedKey(bed), !open); redraw(); }}
        {...tr(`${room ? '' : '🟫 '}${bed || 'Ohne Beet'} · ${members.length} ${members.length === 1 ? 'Pflanze' : 'Pflanzen'}  ${open ? '▴' : '▾'}`)} />
      {light && <div class="note light" {...tr(light)} />}
      {open && (
        <div>
          {members.length > 0
            ? <TaskList plants={members} whole foldKey={tasksKey('bed' + bed)} redraw={redraw} />
            : <p class="note" {...tr(room ? 'Noch keine Pflanzen in diesem Raum.' : 'Noch keine Pflanzen in diesem Beet.')} />}
          {members.map((plant) => <PlantCard key={keyOf(plant)} plant={plant} redraw={redraw} />)}
          {bed && <ConfirmButton class="small alt remove" text={room ? 'Raum entfernen' : 'Beet entfernen'} ask="Wirklich? Pflanzen bleiben erhalten" action={() => removeArea(bed)} />}
        </div>
      )}
    </>
  );
}

export function List({ redraw }) {
  const groups = [...beds(), ''];
  return (
    <div class="list">
      {!plants().length && !beds().length && <p class="sub" {...tr('Noch keine Pflanzen eingetragen.')} />}
      {groups.map((bed) => <Bed key={bed} bed={bed} redraw={redraw} />)}
      <button type="button" class="gpl-newbtn" onClick={openAddPlant} {...tr('+ Pflanze hinzufügen')} />
    </div>
  );
}
