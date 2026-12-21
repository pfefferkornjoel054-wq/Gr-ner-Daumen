// Freie Tage: feste Wochentage (0 = Sonntag) und einzelne Daten, an denen nichts eingeplant wird
import { atNoon } from '../tasks.js';

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('gfd') || 'null');
    if (saved && saved.w && saved.d) return saved;
  } catch (e) { /* unlesbar: wie keine freien Tage */ }
  return { w: [], d: [] };
}
export const freeDays = load();

export const isFree = (day) => freeDays.w.includes(atNoon(day).getDay()) || freeDays.d.includes(day);

function toggle(list, value) {
  const i = list.indexOf(value);
  if (i > -1) list.splice(i, 1);
  else list.push(value);
  try { localStorage.setItem('gfd', JSON.stringify(freeDays)); } catch (e) { /* Speicher voll: gh-storage.js warnt */ }
}
export const toggleWeekday = (weekday) => toggle(freeDays.w, weekday);
export const toggleDate = (day) => toggle(freeDays.d, day);
