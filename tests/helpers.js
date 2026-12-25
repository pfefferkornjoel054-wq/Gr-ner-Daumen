// Gemeinsame Hilfen für die Tests: liefert die App-Dateien direkt aus dem Repo aus (kein Server nötig)
// und ersetzt KI, Ortssuche und Supabase durch Attrappen.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const BASE = 'https://app.test/';
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAeACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDPooorzTxAooooAKKKKACiiigAooooAKKKKAP/2Q==';
const TYPES = { js: 'application/javascript', html: 'text/html', json: 'application/json', css: 'text/css', png: 'image/png', woff: 'font/woff' };

// Nachgebautes Supabase: speichert alles in window.__SB (bleibt über Neuladen erhalten)
const SB_STUB = `
(function(){
  var S = window.__SB;
  function q(){ return { select:function(){return this}, eq:function(){return this},
    maybeSingle: async function(){ return { data: S.row ? { data: S.row } : null, error: null }; } }; }
  window.supabase = { createClient: function(){ return {
    auth: {
      getSession: async function(){ return { data: { session: S.user ? { access_token: 'tok_1234567890abcdefghijkl' } : null } }; },
      onAuthStateChange: function(cb){ setTimeout(function(){ cb('INITIAL_SESSION', S.user ? { user: S.user } : null); }, 20); },
      signOut: async function(){ S.signedOut = 1; }
    },
    from: function(){ var o = q(); o.upsert = async function(r){ S.row = r.data; S.upserts = (S.upserts||0)+1; return { error: null }; }; return o; },
    rpc: async function(n){ S.rpc = n; return { error: null }; },
    storage: { from: function(){ return {
      upload: async function(p){ S.files = S.files || {}; S.files[p] = 1; return { error: null }; },
      download: async function(){ return { data: null, error: { message: 'nicht da' } }; },
      list: async function(dir){ S.files = S.files || {}; var l = Object.keys(S.files).filter(function(k){ return k.indexOf(dir + '/') === 0; }).map(function(k){ return { name: k.slice(dir.length + 1) }; }); return { data: l, error: null }; },
      remove: async function(ps){ ps.forEach(function(p){ delete S.files[p]; }); S.removed = (S.removed||0) + ps.length; return { error: null }; }
    }; } }
  }; } };
})();`;

async function openApp(page, { user = null, row = null, local = {}, ai = null, files = null, weather = null } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.includes('/vendor/supabase-')) return route.fulfill({ body: SB_STUB, contentType: 'application/javascript' });
    if (url.includes('/api/claude')) return ai ? ai(route) : route.fulfill({ status: 503, body: '{}', contentType: 'application/json' });
    if (url.includes('/api/weather') && weather) return weather(route);
    if (url.includes('/api/')) return route.fulfill({ body: '{"items":[]}', contentType: 'application/json' });
    if (!url.startsWith(BASE)) return route.abort();
    const rel = decodeURIComponent(url.slice(BASE.length).split(/[?#]/)[0]) || 'index.html';
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[rel.split('.').pop()] || 'application/octet-stream' });
  });
  await page.addInitScript(({ user, row, local, files }) => {
    window.__SB = JSON.parse(sessionStorage.getItem('__sb') || 'null') || { user, row, files };
    addEventListener('beforeunload', () => sessionStorage.setItem('__sb', JSON.stringify(window.__SB)));
    if (sessionStorage.getItem('__init')) return;
    sessionStorage.setItem('__init', '1');
    localStorage.setItem('gh_tut', '1'); localStorage.setItem('gh_onb', '1');
    if (!user) localStorage.setItem('gh_guest', '1');
    for (const k in local) localStorage.setItem(k, local[k]);
  }, { user, row, local, files });
  await page.goto(BASE);
  await page.waitForFunction(() => document.querySelector('#nav button') && !document.getElementById('ghAuth'));
  return errors;
}

const PLANTS = JSON.stringify([
  { name: 'Tomate', diag: '', todos: [{ t: 'Tomaten ausgeizen', done: false }] },
  { name: 'Rosen', diag: '', todos: [{ t: 'Rosen düngen', done: false }] }
]);

module.exports = { openApp, PLANTS, JPG, BASE };
