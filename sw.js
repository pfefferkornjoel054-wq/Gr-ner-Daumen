// Service Worker: Die App startet auch ohne Netz. Server-Anfragen (/api, Supabase) werden nie zwischengespeichert.
const V = 'gh-v1';
const CORE = ['/', '/index.html', '/manifest.json', '/gh-chat.js', '/gh-indoor.js', '/gh-planner.js', '/gh-simple.js', '/gh-home.js', '/gh-i18n.js', '/gh-account.js', '/gh-design.js', '/gh-design.css', '/gh-region.js', '/gh-shop.js', '/gh-legal.js', '/claude-shim.js', '/supabase-config.js',
  '/fonts/crimson-regular.woff', '/fonts/crimson-semibold.woff', '/fonts/dmsans-var.woff', '/icons/icon-192.png', '/icons/icon-512.png'];
const CDN = 'https://cdn.jsdelivr.net/';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const own = u.origin === self.location.origin;
  if (own && (u.pathname.startsWith('/api/') || u.pathname.startsWith('/.well-known/'))) return;
  if (!own && !r.url.startsWith(CDN)) return;
  // Seiten und Skripte: erst Netz (immer aktuell), sonst Zwischenspeicher. Schriften, Bilder, Übersetzungen: erst Zwischenspeicher.
  const fresh = r.mode === 'navigate' || /\.(js|css|html|json)$/.test(u.pathname) && !u.pathname.startsWith('/i18n/');
  e.respondWith(fresh ? netFirst(r) : cacheFirst(r));
});
async function netFirst(r) {
  const c = await caches.open(V);
  try { const n = await fetch(r); if (n && n.ok) c.put(r, n.clone()); return n; }
  catch (err) { return (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? await c.match('/index.html') : Response.error()); }
}
async function cacheFirst(r) {
  const c = await caches.open(V), m = await c.match(r);
  if (m) return m;
  try { const n = await fetch(r); if (n && (n.ok || n.type === 'opaque')) c.put(r, n.clone()); return n; } catch (err) { return Response.error(); }
}
