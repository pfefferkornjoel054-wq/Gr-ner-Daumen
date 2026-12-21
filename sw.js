// Service Worker: macht die App installierbar und offline nutzbar.
// Nach jeder Änderung an der App die Versionsnummer erhöhen, damit alle Geräte die neue Fassung laden.
var VERSION = 'gh-v12';
var SHELL = [
    '/',
    '/index.html',
    '/manifest.json',
    '/datenschutz.html',
    '/impressum.html',
    '/konto-loeschen.html',
    '/claude-shim.js',
    '/fonts/crimson-regular.woff',
    '/fonts/crimson-semibold.woff',
    '/fonts/dmsans-var.woff',
    '/gh-account.js',
    '/gh-chat.js',
    '/gh-design.css',
    '/gh-design.js',
    '/gh-i18n.js',
    '/gh-indoor.js',
    '/gh-planner.js',
    '/gh-region.js',
    '/gh-shop.js',
    '/gh-simple.js',
    '/i18n/en.json',
    '/i18n/fr.json',
    '/i18n/it.json',
    '/i18n/tr.json',
    '/supabase-config.js',
    '/gh-errors.js',
    '/gh-storage.js',
    '/gh-photos.js',
    '/gh-statusbar.js',
    '/app/gh-app.js',
    '/app/gh-app.css',
    '/icons/icon-192.png',
    '/icons/icon-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION && k !== 'gh-img'; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  var same = url.origin === self.location.origin;
  // KI, Ortssuche und Supabase immer frisch übers Netz, nie aus dem Zwischenspeicher
  if (same && url.pathname.indexOf('/api/') === 0) return;
  if (!same && url.hostname !== 'cdn.jsdelivr.net') return;
  // Fotos der Nutzer liegen im eigenen Bildspeicher (siehe gh-photos.js)
  if (same && url.pathname.indexOf('/ghimg/') === 0) {
    e.respondWith(caches.open('gh-img').then(function (c) { return c.match(url.pathname); }).then(function (r) { return r || new Response('', { status: 404 }); }));
    return;
  }
  function save(r) { if (r && (r.ok || r.type === 'opaque')) { var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(req, cp); }); } return r; }
  // Schriften, Icons und die Supabase-Bibliothek ändern sich nicht: sofort aus dem Speicher
  if (!same || /^\/(fonts|icons)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(save); }));
    return;
  }
  // Alles andere (Seiten, Skripte): zuerst Netz, damit Updates sofort ankommen; offline aus dem Speicher
  e.respondWith(fetch(req).then(save).catch(function () {
    return caches.match(req).then(function (m) { return m || (req.mode === 'navigate' ? caches.match('/') : m); });
  }));
});
