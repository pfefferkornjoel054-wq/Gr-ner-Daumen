// Aufgaben und Einkäufe haben keine eigene Nummer; Preact braucht aber je Eintrag einen festen Schlüssel
const keys = new WeakMap();
let nextKey = 0;

export function keyOf(item) {
  if (!keys.has(item)) keys.set(item, ++nextKey);
  return keys.get(item);
}
