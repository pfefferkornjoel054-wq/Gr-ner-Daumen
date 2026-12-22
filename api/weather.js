// Wettervorhersage für den eingetragenen Ort. Quelle: MET Norway (Lizenz CC BY 4.0, weltweit, auch für bezahlte Apps erlaubt).
// Läuft über den eigenen Server, damit IP-Adressen der Nutzer nicht beim Wetterdienst ankommen.
const { findPlaces, limiter } = require('./_photon.js');
const limited = limiter(30);
const BASE = (process.env.WEATHER_URL || 'https://api.met.no').replace(/\/+$/, '');
// Der Wetterdienst verlangt, dass sich jede App mit Name und Internetadresse zu erkennen gibt
const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const AGENT = 'Gartenhelfer/1.0' + (HOST ? ' https://' + HOST : '');

const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);

// Zeitabschnitte von 1 Stunde (erste Tage) oder 6 Stunden (danach): t = Beginn, h = Länge, rain in mm
function toHours(data) {
  const list = [];
  for (const { time, data: d } of (data.properties && data.properties.timeseries) || []) {
    const next = d.next_1_hours || d.next_6_hours;
    const temp = num(d.instant && d.instant.details && d.instant.details.air_temperature);
    if (!next || temp === null) continue;
    const more = next.details || {};
    const min = num(more.air_temperature_min), max = num(more.air_temperature_max);
    list.push({ t: time, h: d.next_1_hours ? 1 : 6, min: min === null ? temp : Math.min(min, temp), max: max === null ? temp : Math.max(max, temp), rain: num(more.precipitation_amount) || 0 });
  }
  return list;
}

module.exports = async (req, res) => {
  const reply = (status, body, cache = 'no-store') => { res.setHeader('Cache-Control', cache); return res.status(status).json(body); };
  const place = String((req.query && req.query.ort) || '').trim().slice(0, 100);
  if (place.length < 2) return reply(200, { hours: [] });
  if (limited(req)) return reply(429, { hours: [] });

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const found = await findPlaces(place, req.query.lang, ctl.signal);
    const spot = found.find((x) => x.label.toLowerCase() === place.toLowerCase()) || found[0];
    if (!spot || num(spot.lat) === null || num(spot.lon) === null) return reply(200, { hours: [], unknown: true }, 'public, s-maxage=86400');
    // Auf etwa einen Kilometer gerundet: genau genug fürs Wetter
    const r = await fetch(`${BASE}/weatherapi/locationforecast/2.0/complete?lat=${spot.lat.toFixed(2)}&lon=${spot.lon.toFixed(2)}`,
      { signal: ctl.signal, headers: { 'User-Agent': AGENT, Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return reply(200, { place: spot.main, region: spot.kind === 'region', hours: toHours(await r.json()) }, 'public, s-maxage=3600, stale-while-revalidate=3600');
  } catch (e) {
    console.error('Wetter', e && e.message);
    return reply(502, { hours: [], error: true });
  } finally {
    clearTimeout(timer);
  }
};
