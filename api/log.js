// Nimmt Fehlermeldungen aus der App entgegen und schreibt sie ins Vercel-Protokoll
// (Vercel -> Projekt -> Logs, nach "App-Fehler" filtern). Keine Nutzerdaten, nur Fehlertext und Gerätetyp.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600000);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 30;
}
function s(v, n) { return typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').slice(0, n) : ''; }

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || '?';
  if (limited(ip)) return res.status(204).end();
  let b = req.body || {};
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const entry = {
    msg: s(b.msg, 300), src: s(b.src, 120), line: +b.line || 0, col: +b.col || 0,
    stack: s(b.stack, 800), page: s(b.page, 40), ver: s(b.ver, 20), ua: s(req.headers['user-agent'], 160)
  };
  if (!entry.msg) return res.status(204).end();
  console.error('App-Fehler', JSON.stringify(entry));
  return res.status(204).end();
};
