// Neue Pflanze eintragen und ihre Kennung im Plan
import { plants } from '../legacy.js';
import { capitalize } from '../words.js';
import { makeCarePlan } from './carePlan.js';
import { refineLook } from './looks.js';

export const plantId = (plant) => String(plant.at || plant.name);
export const plantById = (id) => plants().find((plant) => plantId(plant) === id);

// Pflegeplan und Aussehen kommen von der KI nach; gespeichert wird beim Aufrufer
export function createPlant(name, bed = '') {
  const plant = { name: capitalize(name), diag: '', todos: [], bed, at: Date.now() };
  plants().push(plant);
  makeCarePlan(plant, { report: true });
  refineLook(name);
  return plant;
}
