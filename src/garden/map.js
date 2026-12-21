// Daten des Plans („gmap“): out = Garten, in = Wohnung, looks = Aussehen der Pflanzen.
// Einträge: t = bed, room, pl (Pflanze, pid), obj (Gegenstand, k) oder furn (Möbel, k); x, y, w, h in Metern
import { overlaps } from './geometry.js';

function load() {
  let m;
  try { m = JSON.parse(localStorage.getItem('gmap') || 'null'); } catch (e) { /* unlesbar: neu anfangen */ }
  if (!m || typeof m !== 'object') m = {};
  m.out = m.out || { W: 10, H: 8, items: [] };
  m.in = m.in || { W: 10, H: 10, items: [], walls: [] };
  if (!m.in.walls.length && !m.in.init) {
    const { W, H } = m.in;
    m.in.walls = [[0, 0, W, 0], [W, 0, W, H], [W, H, 0, H], [0, H, 0, 0]];
    m.in.init = 1;
  }
  m.looks = m.looks || {};
  return m;
}
export const map = load();

export function saveMap() {
  try { localStorage.setItem('gmap', JSON.stringify(map)); } catch (e) { /* Speicher voll: gh-storage.js warnt */ }
}

export const newId = () => 'i' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
export const isArea = (item) => item.t === 'bed' || item.t === 'room';

// Sucht einen freien Platz; ist keiner da, kommt es in die Mitte
export function freeSpot(scene, w, h) {
  const { W, H, items } = map[scene];
  const taken = items.filter((i) => isArea(i) || i.t === 'obj').map((i) => ({ x: i.x - 0.3, y: i.y - 0.3, w: i.w + 0.6, h: i.h + 0.6 }));
  for (let y = scene === 'out' ? 1 : 0.5; y + h <= H - 0.3; y += 0.5) {
    for (let x = 0.5; x + w <= W - 0.3; x += 0.5) {
      const spot = { x, y, w, h };
      if (!taken.some((area) => overlaps(spot, area))) return spot;
    }
  }
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}

export function resizeMap(scene, W, H) {
  const plan = map[scene];
  const old = [plan.W, plan.H], next = [W, H];
  Object.assign(plan, { W, H });
  for (const item of plan.items) {
    item.x = Math.max(0, Math.min(item.x, W - item.w));
    item.y = Math.max(0, Math.min(item.y, H - item.h));
  }
  // Außenwände wandern mit, andere bleiben und werden höchstens gekürzt
  if (plan.walls) plan.walls = plan.walls.map((wall) => wall.map((v, i) => (v === old[i % 2] ? next[i % 2] : Math.min(v, next[i % 2]))));
  saveMap();
}
