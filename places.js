// Ortssuche mit Vorschlägen (Photon / OpenStreetMap). Läuft über den eigenen Server,
// damit die Eingaben der Nutzer nicht direkt bei Dritten ankommen. Treffer werden zwischengespeichert.
const BASE = (process.env.PHOTON_URL || 'https://photon.komoot.io').replace(/\/+$/, '');
const LANGS = ['de', 'en', 'fr', 'it'];
const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 90;
}

module.exports = async (req, res) => {
  const q = String((req.query && req.query.q) || '').trim().slice(0, 60);
  if (q.length < 2) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).json({ items: [] }); }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unbekannt';
  if (limited(ip)) { res.setHeader('Cache-Control', 'no-store'); return res.status(429).json({ items: [] }); }

  const lang = LANGS.includes(req.query.lang) ? req.query.lang : 'default';
  const url = BASE + '/api?q=' + encodeURIComponent(q) + '&limit=12&lang=' + lang +
    ['city', 'locality', 'county', 'state'].map((l) => '&layer=' + l).join('');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Gartenhelfer/1.0', Accept: 'application/json' } });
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
      items.push({ label, main: p.name, sub: parts.slice(1).join(', '), kind: p.type === 'state' || p.type === 'county' ? 'region' : 'ort' });
    });
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({ items: items.slice(0, 6) });
  } catch (e) {
    console.error('Ortssuche', e && e.message);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ items: [], error: true });
  } finally {
    clearTimeout(timer);
  }
};
