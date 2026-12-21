// Fotos einer Pflanze: lesen, entfernen, neues aufnehmen und von der KI mit dem letzten vergleichen
import { askJSON, gardenerPrompt, photoToBlob, plants, redrawGarden, savePlants, shrinkPhoto, speak, toast, toDataURL } from '../legacy.js';

export function photosOf(plant) {
  if (plant.fotos) return plant.fotos;
  return plant.img ? [{ d: plant.at || Date.now(), img: plant.img, note: 'Erstes Foto' }] : [];
}
export function removePhoto(plant, index) {
  plant.fotos = photosOf(plant).filter((_, i) => i !== index);
  savePlants();
}

function pickImage() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => { if (input.files[0]) resolve(input.files[0]); };
    input.click();
  });
}

async function compare(plant, before, file) {
  try {
    const result = await askJSON(gardenerPrompt() + `Das erste Bild zeigt die Pflanze "${plant.name}" (${plant.diag || 'ohne Befund'}) vorher, das zweite nachher. Antworte NUR mit JSON: {"urteil":"besser, gleich oder schlechter","text":"höchstens 3 Sätze in einfachem Deutsch mit dem nächsten Schritt"}`,
      { images: [await photoToBlob(before), await shrinkPhoto(file, 800)] });
    return `${result.urteil}: ${result.text}`;
  } catch (e) {
    return 'Der Vergleich ist hier nicht möglich.';
  }
}

// onStart wird aufgerufen, sobald ein Foto gewählt ist
export async function takePhoto(plant, onStart) {
  const file = await pickImage();
  onStart();
  const earlier = photosOf(plant);
  const photo = { d: Date.now(), note: 'Foto gespeichert.' };
  try {
    photo.img = await toDataURL(await shrinkPhoto(file, 500));
  } catch (e) {
    toast('Das Foto konnte nicht geladen werden.');
    redrawGarden();
    return;
  }
  // Gleich sichern: der Vergleich dauert, und das Foto soll auch bleiben, wenn man die App vorher schließt
  plant.fotos = [...earlier, photo];
  savePlants();
  if (earlier.length) photo.note = await compare(plant, earlier[earlier.length - 1].img, file);
  if (!plants().includes(plant)) return; // inzwischen entfernt
  plant.check = photo.note;
  savePlants();
  speak(photo.note);
  redrawGarden();
}
