// Knöpfe unter dem Plan: je nachdem, was gewählt ist oder gerade gezeichnet wird
import { tr } from '../i18n.js';
import { toast } from '../legacy.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { addArea, removeArea, renameArea } from './areas.js';
import { nameOfKind } from './catalog.js';
import { furnish } from './furnish.js';
import { isArea, map } from './map.js';
import { askName, askSize, pickObject, pickPlant } from './mapSheets.jsx';
import { BED_NAMES, ROOM_NAMES } from './names.js';
import { plantById } from './plants.js';
import { plainName } from './rooms.js';

const Button = ({ text, onClick, kind = '' }) => <button type="button" class={'small alt ' + kind} onClick={onClick} {...tr(text)} />;

function WallTools({ wall, select, onChange }) {
  function remove() {
    map.in.walls = map.in.walls.filter((w) => w !== wall);
    onChange();
  }
  return (
    <>
      <span class="gpl-cap" {...tr('Wand ausgewählt')} />
      <Button text="Entfernen" kind="warn" onClick={remove} />
      <Button text="Fertig" onClick={() => select(null)} />
    </>
  );
}

function ItemTools({ scene, item, select, onChange, onDetails }) {
  const plant = item.t === 'pl' && plantById(item.pid);
  const area = isArea(item);
  const name = plant ? plant.name : area ? plainName(item.name) : nameOfKind(item.k);
  function turn() {
    Object.assign(item, { r: ((item.r || 0) + 90) % 360, w: item.h, h: item.w });
    onChange();
  }
  function addFurniture() {
    toast(furnish(item) ? 'Möbel hinzugefügt' : 'Für diesen Raum kenne ich keine passenden Möbel');
    onChange();
  }
  function remove() {
    if (area) { removeArea(item.name); return; }
    map[scene].items = map[scene].items.filter((i) => i !== item);
    onChange();
  }
  return (
    <>
      <span class="gpl-cap" {...tr(name)} />
      <p class="note gpl-tip" {...tr('Zum Verschieben ziehen. Am weißen Punkt ändern Sie die Größe.')} />
      {!plant && !area && <Button text="Drehen" onClick={turn} />}
      {area && <Button text="Umbenennen" onClick={() => askName('Neuer Name', (value) => renameArea(scene, item, value), { initial: name })} />}
      {item.t === 'room' && <Button text="Einrichten" onClick={addFurniture} />}
      {plant && <Button text="Details" onClick={() => onDetails(plant)} />}
      <ConfirmButton key={item.id} class="small alt warn" text={plant ? 'Vom Plan nehmen' : 'Entfernen'} ms={3500} action={remove} />
      <Button text="Fertig" onClick={() => select(null)} />
    </>
  );
}

function AddTools({ scene, setTool, select, onChange }) {
  const indoor = scene === 'in';
  // Ohne Zeichnen: Name wählen, Platz und Größe sucht die App
  const newArea = () => askName(indoor ? 'Welcher Raum?' : 'Wie heißt das Beet?',
    (name) => select(addArea(scene, name, { raised: !indoor && /hochbeet/i.test(name) })), { chips: indoor ? ROOM_NAMES : BED_NAMES });
  return (
    <>
      <Button text="+ Pflanze" kind="pri" onClick={() => pickPlant(scene, (name) => setTool({ type: 'place', name }))} />
      <Button text={indoor ? '+ Raum' : '+ Beet'} onClick={newArea} />
      <Button text={indoor ? '+ Möbel' : '+ Objekt'} onClick={() => pickObject(scene, (kind) => setTool({ type: 'place', kind }))} />
      <Button text={indoor ? 'Raum ziehen' : 'Beet ziehen'} kind="gh-pro" onClick={() => setTool({ type: 'area' })} />
      {indoor && <Button text="Wand ziehen" kind="gh-pro" onClick={() => setTool({ type: 'wall' })} />}
      <Button text="Plangröße" onClick={() => askSize(scene, onChange)} />
    </>
  );
}

export function Toolbar(props) {
  const { selected, tool, setTool } = props;
  let tools;
  if (tool) tools = <Button text={tool.type === 'wall' ? 'Fertig mit Wänden' : 'Abbrechen'} kind={tool.type === 'wall' ? 'pri' : ''} onClick={() => setTool(null)} />;
  else if (Array.isArray(selected)) tools = <WallTools {...props} wall={selected} />;
  else if (selected) tools = <ItemTools {...props} item={selected} />;
  else tools = <AddTools {...props} />;
  return <div class="gpl-bar">{tools}</div>;
}
