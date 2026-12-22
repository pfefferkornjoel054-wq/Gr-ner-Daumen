// Vercel-Funktion: leitet KI-Anfragen der Gartenhelfer-App an Claude weiter.
// Der API-Schlüssel steht nur hier auf dem Server (Umgebungsvariable ANTHROPIC_API_KEY).

const MODELS = {
  quick: process.env.MODEL_QUICK || 'claude-haiku-5-5',
  standard: process.env.MODEL_STANDARD || 'claude-sonnet-5-5',
};
const MAX_PROMPT = 6000;          // Zeichen
const MAX_SYSTEM = 12000;         // Zeichen; die Anweisung enthält den ganzen Garten und ihre Regeln stehen am Ende
const MAX_IMAGES = 2;
const MAX_IMAGE_B64 = 2000000;    // ca. 1,5 MB pro Bild
const MAX_TOKENS = 2500;
const LIMIT_PER_HOUR = 40;         // Notbremse pro IP und Stunde (pro Serverinstanz)
const hits = new Map();
// Supabase: zählt KI-Anfragen pro Konto bzw. Gast und Tag (siehe supabase-update-2.sql).
// Die Werte sind öffentlich (gleich wie in supabase-config.js); per Umgebungsvariable überschreibbar.
const SB_URL = (process.env.SUPABASE_URL || 'https://jzmqqbwkipmsesqnopbl.supabase.co').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_Uc63UOgFY41_KamY16NfBQ_BGo7UvYC';

// true = erlaubt, false = Tageslimit erreicht, null = Zähler nicht erreichbar
async function quota(token, ip) {
  async function ask(tok) {
    const r = await fetch(SB_URL + '/rest/v1/rpc/use_ai_quota', {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: SB_KEY, authorization: 'Bearer ' + (tok || SB_KEY) },
      body: JSON.stringify({ p_ip: ip }),
    });
    if (r.status === 401 && tok) return ask(''); // abgelaufene Anmeldung: wie Gast zählen
    if (!r.ok) throw new Error('Zähler HTTP ' + r.status);
    return (await r.json()) === true;
  }
  try { return await ask(token); } catch (e) { console.error('KI-Zähler', e && e.message); return null; }
}

// Werkzeug, mit dem die KI Beete, Pflanzen und Aufgaben vorschlägt. Die App trägt sie ein und prüft auf Duplikate.
const TOOL = {
  name: 'garten_eintragen',
  description: 'Trägt neue Beete, Pflanzen, Aufgaben und Einkäufe in Garten, Kalender und Einkaufsliste der Person ein. Nur aufrufen, wenn etwas Neues vorkommt, das in der Liste des aktuellen Gartens fehlt. Nie für reine Wissensfragen.',
  input_schema: {
    type: 'object',
    properties: {
      beete: { type: 'array', items: { type: 'string' }, description: 'Neue Beete, nur der Name, z. B. Hochbeet' },
      einkauf: { type: 'array', items: { type: 'string' }, description: 'Dinge, die gekauft werden müssen, kurzer Name, z. B. Blumenerde' },
      pflanzen: { type: 'array', items: { type: 'object', properties: { name: { type: 'string' }, beet: { type: 'string', description: 'Name des Beets, falls genannt' } }, required: ['name'] } },
      aufgaben: { type: 'array', items: { type: 'object', properties: {
        text: { type: 'string', description: 'Kurze Aufgabe in einfachem Deutsch' },
        datum: { type: 'string', description: 'Spätestens bis, Format JJJJ-MM-TT, nur wenn ein Zeitpunkt genannt oder sinnvoll ist' },
        pflanze: { type: 'string', description: 'Name der Pflanze, falls die Aufgabe zu einer Pflanze gehört' },
        prioritaet: { type: 'integer', description: '1 niedrig bis 3 dringend' },
        aufwand: { type: 'integer', description: '1 gering bis 3 hoch' } }, required: ['text'] } }
    }
  }
};
function str(v, n) { return typeof v === 'string' ? v.trim().slice(0, n) : ''; }
function num(v) { v = Math.round(+v); return v >= 1 && v <= 3 ? v : 2; }
function cleanActions(list) {
  const out = { beete: [], pflanzen: [], aufgaben: [], einkauf: [] };
  list.forEach((a) => {
    if (!a || typeof a !== 'object') return;
    (Array.isArray(a.beete) ? a.beete : []).forEach((x) => { const n = str(x, 40); if (n) out.beete.push(n); });
    (Array.isArray(a.einkauf) ? a.einkauf : []).forEach((x) => { const n = str(x, 60); if (n) out.einkauf.push(n); });
    (Array.isArray(a.pflanzen) ? a.pflanzen : []).forEach((p) => { const n = str(p && p.name, 40); if (n) out.pflanzen.push({ name: n, beet: str(p.beet, 40) }); });
    (Array.isArray(a.aufgaben) ? a.aufgaben : []).forEach((t) => {
      const x = str(t && t.text, 120); if (!x) return;
      out.aufgaben.push({ text: x, datum: /^\d{4}-\d{2}-\d{2}$/.test(t.datum || '') ? t.datum : '', pflanze: str(t.pflanze, 40), prioritaet: num(t.prioritaet), aufwand: num(t.aufwand) });
    });
  });
  out.beete = out.beete.slice(0, 6); out.pflanzen = out.pflanzen.slice(0, 10); out.aufgaben = out.aufgaben.slice(0, 5); out.einkauf = out.einkauf.slice(0, 5);
  return out;
}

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

  // Nur Anfragen von der eigenen Domain (ALLOWED_ORIGIN, z. B. https://meine-domain.at)
  const allowed = (process.env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (allowed.length && !allowed.includes(req.headers.origin)) {
    return res.status(403).json({ error: 'Nicht erlaubt' });
  }
  if (!process.env.ANTHROPIC_API_KEY) return res.status(500).json({ error: 'Server nicht eingerichtet' });

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unbekannt';
  if (limited(ip)) return res.status(429).json({ error: 'Zu viele Anfragen', code: 'limit' });

  const b = req.body || {};
  const auth = String(req.headers.authorization || '');
  const token = /^Bearer [\w.-]{20,}$/.test(auth) ? auth.slice(7) : '';
  const ok = await quota(token, ip);
  if (ok === false) {
    return res.status(429).json({ error: token ? 'Tageslimit erreicht' : 'Tageslimit ohne Konto erreicht', code: token ? 'daily' : 'guest' });
  }
  if (typeof b.prompt !== 'string' || !b.prompt.trim() || b.prompt.length > MAX_PROMPT) {
    return res.status(400).json({ error: 'Ungültige Anfrage' });
  }
  const okTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  const images = (Array.isArray(b.images) ? b.images : []).slice(0, MAX_IMAGES)
    .filter((i) => i && okTypes.includes(i.media_type) && typeof i.data === 'string' && i.data.length < MAX_IMAGE_B64);

  const content = images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.media_type, data: i.data } }));
  content.push({ type: 'text', text: b.prompt });

  const wantJson = !!b.json;
  const hist = [];
  (Array.isArray(b.history) ? b.history : []).slice(-10).forEach((h) => {
    if (!h || typeof h.content !== 'string' || !h.content.trim()) return;
    const role = h.role === 'assistant' ? 'assistant' : 'user';
    const last = hist[hist.length - 1];
    if ((!hist.length && role !== 'user') || (last && last.role === role)) return;
    hist.push({ role, content: h.content.slice(0, 2000) });
  });
  if (hist.length && hist[hist.length - 1].role === 'user') hist.pop();
  const body = {
    model: b.tier === 'quick' ? MODELS.quick : MODELS.standard,
    max_tokens: Math.min(+b.max || 0, MAX_TOKENS) || (wantJson ? MAX_TOKENS : 600), // abgeschnittenes JSON ist unbrauchbar
    messages: hist.concat([{ role: 'user', content }]),
  };
  if (wantJson) body.system = 'Antworte ausschließlich mit gültigem JSON, ohne Markdown und ohne Erklärung davor oder danach.';
  else if (typeof b.system === 'string' && b.system.trim()) body.system = b.system.slice(0, MAX_SYSTEM);
  if (!wantJson && b.actions) body.tools = [TOOL];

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
    const acts = (data.content || []).filter((c) => c.type === 'tool_use' && c.name === 'garten_eintragen').map((c) => c.input);
    return res.status(200).json({ text, truncated: data.stop_reason === 'max_tokens', actions: acts.length ? cleanActions(acts) : null });
  } catch (e) {
    console.error('Fehler', e && e.message);
    return res.status(502).json({ error: 'KI nicht erreichbar' });
  } finally {
    clearTimeout(timer);
  }
};
