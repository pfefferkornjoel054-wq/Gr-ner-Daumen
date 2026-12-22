// „Alle Daten löschen“: entfernt alles außer Sprache und Bedienung (einfach oder Profi).
// Mit Konto leert der nächste Abgleich nach dem Neuladen auch die Sicherung.
import { deleteCloudPhotos } from '../legacy.js';

const KEYS = ['gh', 'gh2', 'gb', 'gs', 'gt', 'gset', 'gz', 'gstar', 'gw', 'gfd', 'gchat', 'gr', 'gmap', 'gview', 'ghow', 'gwetter', 'grenew'];
const NOTE = 'gh_deleted';

export async function deleteAll() {
  await deleteCloudPhotos();
  KEYS.forEach((key) => localStorage.removeItem(key));
  sessionStorage.setItem(NOTE, '1');
  window.location.reload();
}

// Nach dem Neuladen einmal true
export function justDeleted() {
  const yes = !!sessionStorage.getItem(NOTE);
  sessionStorage.removeItem(NOTE);
  return yes;
}
