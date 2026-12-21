// Namen vergleichen, auch bei anderer Schreibweise, mit Artikel oder in der Mehrzahl
const FILLERS = ['der', 'die', 'das', 'ein', 'eine', 'mein', 'meine', 'meinen', 'im', 'am'];

export function matchKey(text) {
  return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
    .filter((w) => w && !FILLERS.includes(w))
    .map((w) => (w.length > 3 ? w.replace(/(en|n|e|s)$/, (end, _, at) => (at >= 3 ? '' : end)) : w))
    .join(' ');
}

export function findByName(list, name, nameOf = (x) => x) {
  const key = matchKey(name);
  return key ? list.find((x) => matchKey(nameOf(x)) === key) : undefined;
}

export function capitalize(text) {
  const s = String(text).trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Meinen zwei Aufgaben dasselbe? Mindestens 70 % der Wörter der kürzeren kommen in der anderen vor.
export function sameTask(a, b) {
  const [A, B] = [a, b].map((t) => matchKey(t).split(' ').filter((w) => w.length > 2));
  if (!A.length || !B.length) return false;
  return A.filter((w) => B.includes(w)).length / Math.min(A.length, B.length) >= 0.7;
}
