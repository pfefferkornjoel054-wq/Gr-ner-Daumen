// Räume der Wohnung. Ein Raum ist ein Beet, dessen Name mit „🏠 “ beginnt.
// So funktionieren Aufgaben, Plan, Chat und Abgleich für beide gleich.
const MARK = '🏠 ';

export const isRoom = (bed) => typeof bed === 'string' && bed.startsWith('🏠');
export const plainName = (bed) => String(bed).replace(/^🏠\s*/, '');
export const roomName = (name) => MARK + plainName(name);

const KINDS = [
  ['kueche', /küche|kueche|kochn/], ['bad', /bad|wc|toilette|dusch/], ['wohn', /wohn|stube|lounge/], ['schlaf', /schlaf/],
  ['buero', /büro|buero|arbeits|office/], ['kinder', /kind|jugend/], ['ess', /ess/], ['flur', /flur|diele|gang|eingang|vorraum/]
];
export function roomKind(bed) {
  const name = plainName(bed).toLowerCase().trim();
  const found = KINDS.find(([, pattern]) => pattern.test(name));
  return found ? found[0] : '';
}

// Lichtlage der Räume, aus früheren Versionen: { '🏠 Bad': 'Nordfenster, wenig Licht' }
function lights() {
  try { return JSON.parse(localStorage.getItem('gr') || '{}') || {}; } catch (e) { return {}; }
}
export const lightOf = (bed) => lights()[bed] || '';
export function renameLight(from, to) {
  const all = lights();
  if (!all[from]) return;
  all[to] = all[from];
  delete all[from];
  localStorage.setItem('gr', JSON.stringify(all));
}
