// Brücke zu den alten Skripten: alles, was die neuen Bildschirme von dort brauchen, läuft über diese Datei.
// Die alten Skripte melden Änderungen mit dem Ereignis "gh-change" (siehe changed() in index.html).
import { useLayoutEffect, useReducer } from 'preact/hooks';

export const plants = () => window.gp || [];
export const ownTasks = () => window.GH_TK || [];
export function shopping() {
  if (!Array.isArray(window.shop)) window.shop = [];
  return window.shop;
}
export function saveShopping(list = shopping()) {
  window.shop = list;
  window.saveX();
}
export const beds = () => window.beds || [];
export const icon = (name) => window.GH_SVG(name);

export const settings = () => window.GH_SET.values;
export const changeSettings = (values) => window.GH_SET.change(values);

// Von alten Skripten gebaute Teile der Einstellungen
export const modePicker = () => window.GH_MODEPICKER();
export const languageRow = () => window.GH_LANGROW();
export const accountCard = () => window.GH_ACCOUNT_CARD; // fehlt ohne Supabase
export function showTutorial() {
  window.show('home');
  window.GH_TUTORIAL();
}

export const go = (screen) => window.GH_GO[screen]();
export const openCamera = () => document.getElementById('foto').click();
export const notifyChange = () => window.changed(); // ohne zu speichern
export const toast = (text) => window.toast(text);
export const zoom = (step) => window.setZ(window.Z + step);

export function saveTasks() {
  window.save2();
  window.GH_TKSAVE();
}
export const savePlants = () => window.save2();
export function saveGarden() {
  saveTasks();
  window.saveX();
}
// Wochenstern und Abzeichen vergeben, wenn alles erledigt ist
export const stars = () => window.GH_STARS();
export const reward = (tasksThisWeek) => window.reward(tasksThisWeek);
export const gardenerPrompt = () => window.GB;
export const askAI = async (prompt, options) => (await window.claude.use('sample'))(prompt, options);
export const askJSON = async (prompt, options) => (await window.claude.use('sample')).json(prompt, options);
export const speak = (text) => window.speak(text);

// Fotos: verkleinern (längste Seite in Pixeln), als Text speichern, wieder als Bild lesen
export const shrinkPhoto = (file, size) => window.small(file, size);
export const toDataURL = (blob) => window.durl(blob);
export const photoToBlob = async (img) => window.d2b(img);

// Abgleich mit dem Konto; ohne Konto-Modul ist immer alles bereit
export const syncReady = () => !window.GH_SYNC_READY || window.GH_SYNC_READY();
export const syncNow = async () => { if (window.GH_PUSH) await window.GH_PUSH(); };

export async function deleteCloudPhotos() {
  try { if (window.GH_PHOTOS_DELETE_CLOUD) await window.GH_PHOTOS_DELETE_CLOUD(); }
  catch (e) { console.error(e); }
}

// Neuen Bildschirm für die alten Skripte erreichbar machen
export function provideScreen(name, id) { window.GH_GO[name] = () => window.show(id); }

// Ruft fn mit der Kennung jedes geöffneten Bildschirms auf; gibt eine Funktion zum Abmelden zurück
export function onShow(fn) {
  const handler = (e) => fn(e.detail);
  window.addEventListener('gh-show', handler);
  return () => window.removeEventListener('gh-show', handler);
}

// Zeichnet den Bildschirm neu, sobald sich Daten oder Einstellungen ändern
export function useGardenData() {
  const [, redraw] = useReducer((n) => n + 1, 0);
  // Sofort anmelden, damit keine Änderung kurz nach dem Start verloren geht
  useLayoutEffect(() => {
    window.addEventListener('gh-change', redraw);
    return () => window.removeEventListener('gh-change', redraw);
  }, []);
  return redraw;
}
