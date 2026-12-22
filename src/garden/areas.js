// Beete und Räume im Plan: anlegen, umbenennen, entfernen, und Pflanzen hineinstellen
import { beds, plants, saveGarden, toast } from '../legacy.js';
import { capitalize } from '../words.js';
import { unfoldBed } from './folds.js';
import { furnish } from './furnish.js';
import { clamp, contains } from './geometry.js';
import { lookOf } from './looks.js';
import { freeSpot, isArea, map, newId, saveMap } from './map.js';
import { plantById, plantId } from './plants.js';
import { isRoom, plainName, renameLight, roomKind, roomName } from './rooms.js';

const BED_SIZE = [2.4, 1.4];
const ROOM_SIZES = { kueche: [3.5, 3], bad: [2.5, 2.5], wohn: [4.5, 4], schlaf: [3.5, 3.5], buero: [3, 3], kinder: [3, 3.5], ess: [3.5, 3], flur: [1.6, 4], '': [3, 3] };

const fullName = (scene, name) => (scene === 'in' ? roomName(name) : plainName(name));
const areaNamed = (scene, name) => map[scene].items.find((item) => isArea(item) && item.name === name);
const isOnMap = (plant) => [...map.out.items, ...map.in.items].some((item) => item.pid === plantId(plant));
export const unplacedPlants = (scene) => plants().filter((plant) => !isOnMap(plant) && isRoom(plant.bed) === (scene === 'in'));

function uniqueName(name) {
  let unique = name;
  for (let i = 2; beds().includes(unique); i++) unique = `${name} ${i}`;
  return unique;
}

// Größe einer Pflanze im Plan: nach ihrer Höhe, aber mindestens so groß, dass man sie trifft (58 Pixel).
// Auf großen Grundstücken zählt ein Ausschnitt von 10 Metern, sonst wären die Pflanzen größer als ihr Beet.
function plantSize(name, scene, screenWidth) {
  const min = 58 / (screenWidth / Math.min(map[scene].W, 10));
  return clamp((lookOf(name).h || 0.6) * 0.8, min, Math.max(min, scene === 'in' ? 1.6 : 3));
}

// Gleicht den Plan mit der Liste ab: Neues bekommt automatisch einen Platz, Entferntes verschwindet
export function syncMap(screenWidth) {
  let changed = false;
  for (const scene of ['out', 'in']) {
    const plan = map[scene];
    const names = beds().filter((bed) => isRoom(bed) === (scene === 'in'));
    const kept = plan.items.filter((item) => (isArea(item) ? names.includes(item.name) : item.t !== 'pl' || plantById(item.pid)));
    if (kept.length < plan.items.length) { plan.items = kept; changed = true; }
    for (const name of names) {
      if (areaNamed(scene, name)) continue;
      const [w, h] = scene === 'in' ? [3.5, 3] : BED_SIZE;
      const area = { id: newId(), t: scene === 'in' ? 'room' : 'bed', name, ...freeSpot(scene, w, h) };
      plan.items.push(area);
      if (scene === 'in') furnish(area);
      changed = true;
    }
    for (const plant of plants()) {
      const area = !isOnMap(plant) && areaNamed(scene, plant.bed || '');
      if (!area) continue;
      const neighbours = plants().filter((p) => p.bed === area.name);
      const n = neighbours.indexOf(plant);
      const size = plantSize(plant.name, scene, screenWidth);
      const x = area.x + (n + 0.5) * area.w / neighbours.length;
      const bottom = area.y + area.h * (scene === 'in' ? 0.5 : 0.78) + (n % 2 ? 0.12 : 0);
      plan.items.push({ id: newId(), t: 'pl', pid: plantId(plant), x: x - size / 2, y: clamp(bottom - size, 0, plan.H - size), w: size, h: size });
      changed = true;
    }
  }
  if (changed) saveMap();
}

// spot: Platz im Plan, sonst sucht die App einen; raised: Hochbeet
export function addArea(scene, name, { spot, raised = false } = {}) {
  const plain = capitalize(plainName(name));
  if (!plain) return null;
  const full = uniqueName(fullName(scene, plain));
  const { x, y, w, h } = spot || freeSpot(scene, ...(scene === 'in' ? ROOM_SIZES[roomKind(plain)] : BED_SIZE));
  const area = { id: newId(), t: scene === 'in' ? 'room' : 'bed', name: full, x, y, w, h, hoch: raised ? 1 : 0 };
  beds().push(full);
  map[scene].items.push(area);
  const furnished = scene === 'in' && furnish(area);
  saveMap();
  saveGarden();
  if (scene === 'out') toast('Beet angelegt');
  else toast(furnished ? `${plainName(full)} ist eingerichtet. Möbel lassen sich verschieben.` : 'Raum angelegt');
  return area;
}

export function renameArea(scene, area, name) {
  const old = area.name;
  if (!plainName(name).trim() || fullName(scene, name.trim()) === old) return;
  const full = uniqueName(fullName(scene, name.trim()));
  beds()[beds().indexOf(old)] = full;
  for (const plant of plants()) if (plant.bed === old) plant.bed = full;
  renameLight(old, full);
  area.name = full;
  saveMap();
  saveGarden();
}

// Entfernt Beet oder Raum mit den Möbeln darin. Die Pflanzen bleiben in der Liste „Ohne Beet“.
export function removeArea(name) {
  const plan = map[isRoom(name) ? 'in' : 'out'];
  const area = plan.items.find((item) => isArea(item) && item.name === name);
  const inside = plants().filter((plant) => plant.bed === name);
  const ids = inside.map(plantId);
  plan.items = plan.items.filter((item) => item !== area && !ids.includes(item.pid) &&
    !(area && item.t === 'furn' && contains(area, item.x + item.w / 2, item.y + item.h / 2)));
  for (const plant of inside) plant.bed = '';
  if (beds().includes(name)) beds().splice(beds().indexOf(name), 1);
  if (inside.length) unfoldBed('');
  saveMap();
  saveGarden();
}

// Trägt bei der Pflanze ein, in welchem Beet oder Raum sie nach dem Verschieben steht
export function assignToArea(scene, item) {
  const plant = plantById(item.pid);
  const area = map[scene].items.find((a) => isArea(a) && contains(a, item.x + item.w / 2, item.y + item.h * 0.95));
  const before = plant.bed || '';
  const now = area ? area.name : scene === 'in' ? before : '';
  if (now === before) return;
  plant.bed = now;
  saveGarden();
  toast(area ? `${plant.name} steht jetzt in „${plainName(now)}“` : `${plant.name} steht frei im Garten`);
}

export function placePlant(scene, plant, point, screenWidth) {
  const id = plantId(plant);
  for (const plan of [map.out, map.in]) plan.items = plan.items.filter((item) => item.pid !== id);
  const { W, H, items } = map[scene];
  const size = plantSize(plant.name, scene, screenWidth);
  const item = { id: newId(), t: 'pl', pid: id, x: clamp(point.x - size / 2, 0, W - size), y: clamp(point.y - size * 0.9, 0, H - size), w: size, h: size };
  items.push(item);
  assignToArea(scene, item);
  saveMap();
  saveGarden();
  return item;
}
