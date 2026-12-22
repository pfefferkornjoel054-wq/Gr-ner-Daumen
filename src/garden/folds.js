// Was in der Garten-Liste auf- oder zugeklappt ist (bis zum nächsten Laden der App)
const state = new Map();

export const isOpen = (key, initially = false) => state.get(key) ?? initially;
export const setOpen = (key, open) => { state.set(key, open); };

export const bedKey = (bed) => 'b:' + (bed || '');
export const sectionKey = (id) => 's:' + id;
export const tasksKey = (name) => 't:' + name;
export const plantKey = (plant) => 'p:' + plant.name + (plant.at || '');
export const moreKey = (plant) => 'm:' + plantKey(plant);

// Es ist immer nur ein Beet oder Raum offen, sonst wird die Liste zu lang
export function unfoldBed(bed) {
  for (const key of state.keys()) if (key.startsWith(bedKey(''))) state.delete(key);
  setOpen(bedKey(bed), true);
}
