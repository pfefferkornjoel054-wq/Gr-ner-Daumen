// Was in der Garten-Liste auf- oder zugeklappt ist (bis zum nächsten Laden der App)
const state = new Map();

export const isOpen = (key, initially = false) => state.get(key) ?? initially;
export const setOpen = (key, open) => { state.set(key, open); };

export const bedKey = (bed) => 'b:' + (bed || '');
export const tasksKey = (name) => 't:' + name;
export const plantKey = (plant) => plant.name + (plant.at || '');
export const unfoldBed = (bed) => setOpen(bedKey(bed), true);
