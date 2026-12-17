// Vercel-Funktion: löscht das Konto der angemeldeten Person samt gesicherten Daten (Tabelle app_data
// wird über "on delete cascade" mit gelöscht). Benötigt die Umgebungsvariable SUPABASE_SERVICE_ROLE_KEY.
// Der Schlüssel steht nur hier auf dem Server und darf nie in die App.

const SB_URL = (process.env.SUPABASE_URL || 'https://jzmqqbwkipmsesqnopbl.supabase.co').replace(/\/+$/, '');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Nur POST' });

  const allowed = (process.env.ALLOWED_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (allowed.length && !allowed.includes(req.headers.origin)) return res.status(403).json({ error: 'Nicht erlaubt' });

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return res.status(500).json({ error: 'Server nicht eingerichtet' });

  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return res.status(401).json({ error: 'Nicht angemeldet' });

  try {
    // 1. Wer ist das? Das Zugriffstoken der Person prüfen lassen.
    const who = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
    if (!who.ok) return res.status(401).json({ error: 'Anmeldung abgelaufen' });
    const user = await who.json();
    if (!user || !user.id) return res.status(401).json({ error: 'Anmeldung abgelaufen' });

    // 2. Nur genau dieses Konto löschen.
    const del = await fetch(SB_URL + '/auth/v1/admin/users/' + encodeURIComponent(user.id), {
      method: 'DELETE', headers: { apikey: key, Authorization: 'Bearer ' + key }
    });
    if (!del.ok) return res.status(502).json({ error: 'Löschen nicht möglich' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({ error: 'Server nicht erreichbar' });
  }
};
