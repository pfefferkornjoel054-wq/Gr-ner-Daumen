// Stellt passende Möbel in einen Raum; gibt zurück, wie viele Platz hatten
import { sizeOfKind } from './catalog.js';
import { map, newId } from './map.js';
import { roomKind } from './rooms.js';

const GAP = 0.12; // Abstand zur Wand

// Je Raumart: put(Möbel, x, y, Breite, Länge) mit x und y ab der Raumecke; w und h sind die Raummaße
const LAYOUTS = {
  kueche(put, w, h) {
    const counter = Math.min(w - 2 * GAP - 0.65, 3);
    put('zeile', GAP, GAP, counter, 0.6);
    put('herd', GAP + 0.6, GAP);
    put('spuele', GAP + Math.min(1.4, counter - 0.8), GAP);
    put('kuehl', w - GAP - 0.6, GAP);
    if (w < 2.4 || h < 2.8) return;
    const x = w / 2 - 0.6, y = h / 2 + 0.1;
    put('tisch', x, y, 1.2, 0.8);
    for (const [dx, dy] of [[0.15, -0.5], [0.6, -0.5], [0.15, 0.85], [0.6, 0.85]]) put('stuhl', x + dx, y + dy);
  },
  bad(put, w, h) {
    put('wanne', GAP, GAP, 0.75, Math.min(1.7, h - 2 * GAP));
    put('becken', w - GAP - 0.6, GAP);
    put('wc', w - GAP - 0.45, h - GAP - 0.65);
    if (w >= 2.6) put('dusche', w / 2 - 0.2, h - GAP - 0.9);
  },
  wohn(put, w, h) {
    const sofa = Math.min(2.1, w - 2 * GAP), carpet = Math.min(2, w - 1);
    put('teppich', w / 2 - carpet / 2, h - GAP - 2.2, carpet, 1.3);
    put('sofa', w / 2 - sofa / 2, h - GAP - 0.9, sofa, 0.9);
    put('couch', w / 2 - 0.5, h - GAP - 1.7);
    put('regal', w / 2 - 0.6, GAP, 1.2, 0.35);
  },
  schlaf(put, w, h) {
    const bed = Math.min(1.6, w - 1.2);
    put('bett', w / 2 - bed / 2, GAP, bed, 2);
    put('nacht', w / 2 - bed / 2 - 0.5, GAP);
    put('nacht', w / 2 + bed / 2 + 0.05, GAP);
    put('schrank', w / 2 - 0.8, h - GAP - 0.6);
  },
  buero(put, w, h) {
    put('schreib', w / 2 - 0.6, GAP);
    put('stuhl', w / 2 - 0.22, GAP + 0.7);
    put('regal', GAP, h - GAP - 0.35, Math.min(1.2, w - 2 * GAP), 0.35);
  },
  kinder(put, w, h) {
    put('bett', GAP, GAP, 0.9, 1.9);
    put('schreib', w - GAP - 1.2, h - GAP - 0.6);
    put('teppich', w / 2 - 0.6, h / 2 - 0.4, 1.2, 0.8);
  },
  ess(put, w, h) {
    const x = w / 2 - 0.7, y = h / 2 - 0.45;
    put('tisch', x, y);
    for (const [dx, dy] of [[0.15, -0.55], [0.8, -0.55], [0.15, 1], [0.8, 1]]) put('stuhl', x + dx, y + dy);
  },
  flur(put, w) {
    put('garderobe', GAP, GAP, Math.min(1, w - 2 * GAP), 0.35);
  }
};

export function furnish(room) {
  const layout = LAYOUTS[roomKind(room.name)];
  if (!layout) return 0;
  const before = map.in.items.length;
  layout((kind, x, y, w = sizeOfKind(kind)[0], h = sizeOfKind(kind)[1]) => {
    const fits = x >= 0 && y >= 0 && x + w <= room.w + 0.01 && y + h <= room.h + 0.01;
    if (fits) map.in.items.push({ id: newId(), t: 'furn', k: kind, x: room.x + x, y: room.y + y, w, h, r: 0 });
  }, room.w, room.h);
  return map.in.items.length - before;
}
