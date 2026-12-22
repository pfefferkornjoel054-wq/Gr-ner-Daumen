// Ortssuche bei Photon (OpenStreetMap), gemeinsam genutzt von places.js und weather.js.
// Dateien mit _ am Anfang sind für Vercel keine eigenen Adressen.
const BASE = (process.env.PHOTON_URL || 'https://photon.komoot.io').replace(/\/+$/, '');
const LANGS = ['de', 'en', 'fr', 'it'];

// Ergebnis: [{ label, main, sub, kind: 'ort' | 'region', lat, lon }]
async function findPlaces(q, lang, signal) {
  const url = BASE + '/api?q=' + encodeURIComponent(q) + '&limit=12&lang=' + (LANGS.includes(lang) ? lang : 'default') +
    ['city', 'locality', 'county', 'state'].map((l) => '&layer=' + l).join('');
  const r = await fetch(url, { signal, headers: { 'User-Agent': 'Gartenhelfer/1.0', Accept: 'application/json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const data = await r.json();
  const seen = {}, items = [];
  (data.features || []).forEach((f) => {
    const p = f.properties || {};
    if (!p.name) return;
    const parts = [p.name];
    if (p.state && p.state !== p.name) parts.push(p.state);
    if (p.country) parts.push(p.country);
    const label = parts.join(', ');
    if (seen[label.toLowerCase()]) return;
    seen[label.toLowerCase()] = 1;
    const [lon, lat] = (f.geometry && f.geometry.coordinates) || [];
    items.push({ label, main: p.name, sub: parts.slice(1).join(', '), kind: p.type === 'state' || p.type === 'county' ? 'region' : 'ort', lat, lon });
  });
  return items;
}

// Notbremse pro IP und Minute (pro Serverinstanz)
function limiter(perMinute) {
  const hits = new Map();
  return (req) => {
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unbekannt';
    const now = Date.now();
    const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
    list.push(now);
    hits.set(ip, list);
    if (hits.size > 5000) hits.clear();
    return list.length > perMinute;
  };
}

module.exports = { findPlaces, limiter };
