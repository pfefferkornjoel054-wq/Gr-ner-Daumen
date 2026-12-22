// Garten als Liste: oben die Beete, darunter die Räume. Ein Beet zeigt aufgeklappt seine Pflanzen, eine Pflanze ihre Aufgaben.
import { useEffect, useRef, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { beds, plants } from '../legacy.js';
import { weekTasks } from '../tasks.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { keyOf } from '../ui/keyOf.js';
import { openAddPlant } from './AddPlant.jsx';
import { removeArea } from './areas.js';
import { bedKey, isOpen, plantKey, sectionKey, setOpen, tasksKey, unfoldBed } from './folds.js';
import { plantPicture } from './looks.js';
import { PlantDetails } from './PlantCard.jsx';
import { isRoom, lightOf, plainName } from './rooms.js';
import { TaskList } from './Tasks.jsx';

const SEARCH_FROM = 8; // ab so vielen Pflanzen lohnt sich das Suchfeld

const Due = ({ count }) => (count > 0 ? <small class="due" {...tr(count + ' offen')} /> : null);
const bedName = (bed) => (bed ? plainName(bed) : 'Ohne Beet');

// Zeile zum Aufklappen. Liegt sie nach dem Öffnen außerhalb des Bildschirms, rückt sie wieder ins Bild.
function Row({ class: cls, open, onToggle, reveal, children }) {
  const row = useRef(null);
  const show = () => row.current?.scrollIntoView({ block: 'nearest' });
  useEffect(() => { if (reveal) row.current.scrollIntoView({ block: 'start' }); }, [reveal]);
  function toggle() {
    onToggle();
    if (!open) requestAnimationFrame(show);
  }
  return <button ref={row} type="button" class={'alt row ' + cls} aria-expanded={open} onClick={toggle}>{children}</button>;
}

function PlantRow({ plant, due, where, reveal, redraw }) {
  const open = isOpen(plantKey(plant));
  return (
    <div class={'plant' + (open ? ' open' : '')}>
      <Row class="plantrow" open={open} reveal={reveal} onToggle={() => { setOpen(plantKey(plant), !open); redraw(); }}>
        <span class="pic" dangerouslySetInnerHTML={{ __html: plantPicture(plant.name, isRoom(plant.bed)) }} />
        <span class="what">
          <b translate={false}>{plant.name}</b>
          {where && <small {...tr(bedName(plant.bed))} />}
        </span>
        <Due count={due(plant)} />
      </Row>
      {open && <PlantDetails plant={plant} redraw={redraw} />}
    </div>
  );
}

function Bed({ bed, members, due, focus, redraw }) {
  const open = isOpen(bedKey(bed), !beds().length); // ganz ohne Beete sieht man die Pflanzen gleich
  const room = isRoom(bed);
  const light = lightOf(bed);
  function toggle() {
    if (open) setOpen(bedKey(bed), false);
    else unfoldBed(bed);
    redraw();
  }
  return (
    <div class={'area' + (open ? ' open' : '')}>
      <Row class="bed" open={open} onToggle={toggle}>
        <span class="what">
          <b {...tr(bedName(bed))} />
          {members.length > 0
            ? <small translate={false}>{members.map((plant) => plant.name).join(', ')}</small>
            : <small {...tr('Noch leer')} />}
        </span>
        <Due count={members.reduce((sum, plant) => sum + due(plant), 0)} />
      </Row>
      {open && (
        <div class="inside">
          {light && <div class="note" {...tr(light)} />}
          {!members.length && <p class="note" {...tr(room ? 'Noch keine Pflanzen in diesem Raum.' : 'Noch keine Pflanzen in diesem Beet.')} />}
          {members.map((plant) => <PlantRow key={keyOf(plant)} plant={plant} due={due} reveal={plant === focus} redraw={redraw} />)}
          {members.length > 1 && <TaskList plants={members} whole foldKey={tasksKey('bed' + bed)} redraw={redraw} />}
          {bed && <ConfirmButton class="small alt remove" text={room ? 'Raum entfernen' : 'Beet entfernen'} ask="Wirklich? Pflanzen bleiben erhalten" action={() => removeArea(bed)} />}
        </div>
      )}
    </div>
  );
}

function Section({ id, title, groups, redraw, ...rest }) {
  if (!groups.length) return null;
  const open = isOpen(sectionKey(id), true);
  const count = groups.reduce((sum, [, members]) => sum + members.length, 0);
  return (
    <section>
      <button type="button" class="alt row head" aria-expanded={open} onClick={() => { setOpen(sectionKey(id), !open); redraw(); }}>
        <b {...tr(title)} />
        <small {...tr(`${count} ${count === 1 ? 'Pflanze' : 'Pflanzen'}`)} />
      </button>
      {open && <div class="areas">{groups.map(([bed, members]) => <Bed key={bed} bed={bed} members={members} redraw={redraw} {...rest} />)}</div>}
    </section>
  );
}

function Results({ text, due, redraw }) {
  const found = plants().filter((plant) => `${plant.name} ${bedName(plant.bed)}`.toLowerCase().includes(text));
  if (!found.length) return <p class="sub" role="status" {...tr('Keine Pflanze gefunden.')} />;
  return <div class="areas found">{found.map((plant) => <PlantRow key={keyOf(plant)} plant={plant} due={due} where redraw={redraw} />)}</div>;
}

// focus: Pflanze, zu der die Liste gleich springt
export function List({ focus, redraw }) {
  const [search, setSearch] = useState('');
  const open = weekTasks(plants(), [], new Set());
  const due = (plant) => open.filter((x) => x.plant === plant).length;
  const groups = [...beds(), ''].map((bed) => [bed, plants().filter((plant) => (plant.bed || '') === bed)]);
  const loose = groups.at(-1)[1];
  const searchable = plants().length >= SEARCH_FROM;
  const text = searchable ? search.trim().toLowerCase() : '';
  const shared = { due, focus, redraw };
  return (
    <div class="list">
      {!plants().length && !beds().length && <p class="sub" {...tr('Noch keine Pflanzen eingetragen.')} />}
      {searchable && <input type="search" class="search" value={search} placeholder={tr('Pflanze suchen').children} aria-label={tr('Pflanze suchen').children} onInput={(e) => setSearch(e.currentTarget.value)} />}
      {text ? <Results text={text} due={due} redraw={redraw} /> : (
        <>
          <Section id="out" title="Garten" groups={groups.filter(([bed]) => bed && !isRoom(bed))} {...shared} />
          <Section id="in" title="Wohnung" groups={groups.filter(([bed]) => isRoom(bed))} {...shared} />
          {loose.length > 0 && <div class="areas"><Bed bed="" members={loose} {...shared} /></div>}
        </>
      )}
      <button type="button" class="gpl-newbtn" onClick={openAddPlant} {...tr('+ Pflanze hinzufügen')} />
    </div>
  );
}
