// Pflanze hinzufügen: Name, dann Standort. Der eine Weg für Startseite, Garten und Einführung.
import { useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { beds, openCamera, saveGarden, toast } from '../legacy.js';
import { capitalize } from '../words.js';
import { unfoldBed } from './folds.js';
import { BED_NAMES, COMMON_PLANTS, ROOM_NAMES } from './names.js';
import { PlantPreview } from './PlantPreview.jsx';
import { createPlant } from './plants.js';
import { isRoom, plainName, roomName } from './rooms.js';
import { Chips, openSheet, TextInput } from './Sheet.jsx';

function NameStep({ name, setName, onNext, onPhoto }) {
  const ready = !!name.trim();
  return (
    <div>
      <PlantPreview name={name.trim()} hint="Hier erscheint Ihre Pflanze." />
      <TextInput value={name} placeholder="Name, z. B. Tomate oder Monstera" onChange={setName} onEnter={() => ready && onNext()} />
      <Chips names={COMMON_PLANTS} onPick={setName} />
      <button disabled={!ready} onClick={onNext} {...tr('Weiter')} />
      <button class="alt" onClick={onPhoto} {...tr('Lieber per Foto erkennen')} />
    </div>
  );
}

function PlaceStep({ name, onPick, onNew, onBack }) {
  const options = [
    ...beds().map((bed) => [(isRoom(bed) ? '' : '🟫 ') + bed, () => onPick(bed)]),
    ['+ Neues Beet', () => onNew('bed')], ['+ Neuer Raum', () => onNew('room')], ['Weiß ich noch nicht', () => onPick('')]
  ];
  return (
    <div>
      <p class="gpl-q" {...tr(`Wo steht ${capitalize(name)}?`)} />
      <div class="gpl-chips">
        {options.map(([text, pick]) => <button key={text} type="button" class="gpl-chip txt" onClick={pick} {...tr(text)} />)}
      </div>
      <button class="alt small" onClick={onBack} {...tr('Zurück')} />
    </div>
  );
}

function NewPlaceStep({ room, onPick }) {
  const [name, setName] = useState('');
  function pick(value) {
    const plain = capitalize(plainName(value.trim()));
    if (plain) onPick(room ? roomName(plain) : plain);
  }
  return (
    <div>
      <p class="gpl-q" {...tr(room ? 'Welcher Raum?' : 'Wie heißt das neue Beet?')} />
      <Chips names={room ? ROOM_NAMES.slice(0, 5) : BED_NAMES} onPick={pick} />
      <TextInput value={name} placeholder={room ? 'z. B. Wohnzimmer' : 'z. B. Gemüsebeet'} onChange={setName} onEnter={() => pick(name)} />
      <button onClick={() => pick(name)} {...tr('Übernehmen')} />
    </div>
  );
}

function AddPlant({ close }) {
  const [step, setStep] = useState('name');
  const [name, setName] = useState('');
  function finish(bed) {
    close();
    if (bed && !beds().includes(bed)) beds().push(bed);
    const plant = createPlant(name, bed);
    unfoldBed(bed);
    saveGarden();
    toast(`${plant.name} ist angelegt. Der Pflegeplan erscheint gleich im Plan.`);
  }
  if (step === 'name') return <NameStep name={name} setName={setName} onNext={() => setStep('place')} onPhoto={() => { close(); openCamera(); }} />;
  if (step === 'place') return <PlaceStep name={name} onPick={finish} onNew={setStep} onBack={() => setStep('name')} />;
  return <NewPlaceStep room={step === 'room'} onPick={finish} />;
}

export const openAddPlant = () => openSheet('Pflanze hinzufügen', AddPlant);
