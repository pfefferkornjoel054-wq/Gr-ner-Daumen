// Vercel-Funktion: leitet KI-Anfragen der Gartenhelfer-App an Claude weiter.
// Der API-Schlüssel steht nur hier auf dem Server (Umgebungsvariable ANTHROPIC_API_KEY).

const MODELS = {
  quick: process.env.MODEL_QUICK || 'claude-haiku-5-5',
  standard: process.env.MODEL_STANDARD || 'claude-sonnet-5-5',
};
const MAX_PROMPT = 6000;          // Zeichen
const MAX_IMAGES = 2;
const MAX_IMAGE_B64 = 2000000;    // ca. 1,5 MB pro Bild
const LIMIT_PER_HOUR = 40;        // Anfragen pro IP und Stunde (pro Serverinstanz, nur Grobschutz)
const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT_PER_HOUR;
}

function extractJson(text) {
  let t = String(text || '').replace(/```json|```/g, '').trim();
  try { return JSON.parse(t); } catch (e) {}
  const a = Math.min(...['{', '['].map((c) => { const i = t.indexOf(c); return i < 0 ? Infinity : i; }));
  const b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (a !== Infinity && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('kein JSON');
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Nur POST' });


  // Nur Anfragen von erlaubten Domains
  const allowed = (process.env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const origin = (req.headers.origin || '').replace(/\/$/, '');

  if (allowed.length && !allowed.includes(origin)) {
    console.error('Origin blockiert:', origin);
    console.error('Erlaubte Origins:', allowed);
    return res.status(403).json({ error: 'Nicht erlaubt' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'Server nicht eingerichtet' });
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unbekannt';
  if (limited(ip)) return res.status(429).json({ error: 'Zu viele Anfragen' });

  const b = req.body || {};
  if (typeof b.prompt !== 'string' || !b.prompt.trim() || b.prompt.length > MAX_PROMPT) {
    return res.status(400).json({ error: 'Ungültige Anfrage' });
  }
  const okTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const images = (Array.isArray(b.images) ? b.images : []).slice(0, MAX_IMAGES)
    .filter((i) => i && okTypes.includes(i.media_type) && typeof i.data === 'string' && i.data.length < MAX_IMAGE_B64);

  const content = images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.media_type, data: i.data } }));
  content.push({ type: 'text', text: b.prompt });

  const wantJson = !!b.json;
  const body = {
    model: b.tier === 'quick' ? MODELS.quick : MODELS.standard,
    max_tokens: wantJson ? 900 : 600,
    messages: [{ role: 'user', content }],
  };
  if (wantJson) body.system = 'Antworte ausschließlich mit gültigem JSON, ohne Markdown und ohne Erklärung davor oder danach.';

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: ctl.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      console.error('Anthropic-Fehler', r.status, (await r.text()).slice(0, 300));
      return res.status(502).json({ error: 'KI nicht erreichbar' });
    }
    const data = await r.json();
    const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
    if (wantJson) return res.status(200).json({ data: extractJson(text) });
    return res.status(200).json({ text });
  } catch (e) {
    console.error('Fehler', e && e.message);
    return res.status(502).json({ error: 'KI nicht erreichbar' });
  } finally {
    clearTimeout(timer);
  }
};
