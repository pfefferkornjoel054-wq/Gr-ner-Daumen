// Ortssuche mit Vorschlägen (Photon / OpenStreetMap). Läuft über den eigenen Server,
// damit die Eingaben der Nutzer nicht direkt bei Dritten ankommen. Treffer werden zwischengespeichert.
const { findPlaces, limiter } = require('./_photon.js');
const limited = limiter(90);

module.exports = async (req, res) => {
  const q = String((req.query && req.query.q) || '').trim().slice(0, 60);
  if (q.length < 2) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).json({ items: [] }); }
  if (limited(req)) { res.setHeader('Cache-Control', 'no-store'); return res.status(429).json({ items: [] }); }

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 4000);
  try {
    const items = (await findPlaces(q, req.query.lang, ctl.signal)).slice(0, 6).map(({ label, main, sub, kind }) => ({ label, main, sub, kind }));
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({ items });
  } catch (e) {
    console.error('Ortssuche', e && e.message);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ items: [], error: true });
  } finally {
    clearTimeout(timer);
  }
};
