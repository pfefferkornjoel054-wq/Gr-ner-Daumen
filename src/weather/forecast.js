// Wettervorhersage: vom eigenen Server holen, auf dem Gerät merken und je Tag zusammenfassen
import { notifyChange, settings } from '../legacy.js';
import { isoDay } from '../tasks.js';

const KEY = 'gwetter';
const HOUR = 36e5;
const FRESH = 2 * HOUR; // so lange wird nicht neu gefragt
const USABLE = 24 * HOUR; // ältere Vorhersagen (z. B. ohne Netz) werden nicht mehr gezeigt
const RETRY = HOUR / 6;
const DAYS = 5; // weiter voraus ist die Vorhersage zu unsicher

let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* neu laden */ }
let lastTry = { place: '', at: 0 };

const current = () => (saved && saved.reg === settings().reg && Date.now() - saved.at < USABLE ? saved : null);

export async function loadWeather() {
  const { reg } = settings();
  const now = Date.now();
  if (!reg || document.hidden) return;
  if (current() && now - saved.at < FRESH) return;
  if (lastTry.place === reg && now - lastTry.at < RETRY) return;
  lastTry = { place: reg, at: now };
  try {
    const res = await fetch(`/api/weather?ort=${encodeURIComponent(reg)}&lang=${encodeURIComponent(localStorage.getItem('gl') || 'de')}`);
    if (!res.ok) return;
    const { hours, place, region, unknown } = await res.json();
    if (!Array.isArray(hours) || settings().reg !== reg) return;
    saved = { reg, at: now, place, region: !!region, unknown: !!unknown, hours };
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* Speicher voll: gilt bis zum Neuladen */ }
    notifyChange();
  } catch (e) { /* ohne Netz: beim nächsten Mal */ }
}

export function startWeather() {
  window.addEventListener('gh-change', loadWeather);
  document.addEventListener('visibilitychange', loadWeather);
  loadWeather();
}

// Abschnitte, die noch nicht vorbei sind
export function hoursAhead() {
  const data = current();
  return data ? data.hours.filter((x) => new Date(x.t).getTime() + x.h * HOUR > Date.now()) : [];
}

// Ab heute je Tag: { day, min, max, rain }
export function forecast() {
  const days = [];
  for (const { t, min, max, rain } of hoursAhead()) {
    const day = isoDay(Math.max(new Date(t).getTime(), Date.now()));
    let entry = days.find((x) => x.day === day);
    if (!entry) {
      if (days.length === DAYS) break;
      days.push(entry = { day, min, max, rain: 0 });
    }
    entry.min = Math.min(entry.min, min);
    entry.max = Math.max(entry.max, max);
    entry.rain += rain;
  }
  return days;
}

export const weatherPlace = () => current() || {};

// Für die KI
export function weatherText() {
  const days = forecast();
  if (!days.length) return '';
  return 'Wettervorhersage für den Ort: ' + days.map((x) => `${x.day}: ${Math.round(x.min)} bis ${Math.round(x.max)} Grad, ${Math.round(x.rain)} mm Niederschlag`).join('; ') +
    '. Berücksichtige das bei allem, was draußen steht. ';
}
