// Fotos aus dem knappen Browser-Speicher (localStorage, ca. 5 MB) herausholen.
// Jedes Foto wird als eigene Datei im Bildspeicher des Geräts (Cache Storage, viel mehr Platz) abgelegt;
// in den Gartendaten steht danach nur noch ein kurzer Verweis wie "/ghimg/ab12….jpg".
// Mit Konto wird jedes Foto zusätzlich in Supabase Storage gesichert und auf neuen Geräten von dort geladen.
(function () {
  'use strict';
  if (!window.caches || !window.crypto || !crypto.subtle) return; // sehr alte Browser: alles bleibt wie bisher
  var CACHE = 'gh-img', PFX = '/ghimg/', BUCKET = 'fotos';
  var DATA_RE = /data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+\/=]+/g;
  var SP = Storage.prototype, oSet = SP.setItem;

  function isRef(u) { return typeof u === 'string' && u.indexOf(PFX) === 0; }
  function idOf(ref) { return ref.slice(PFX.length).replace(/\.jpg$/, ''); }
  function toBlob(u) {
    var a = u.split(','), m = a[0].match(/:(.*?);/)[1], s = atob(a[1]), n = s.length, x = new Uint8Array(n);
    while (n--) x[n] = s.charCodeAt(n);
    return new Blob([x], { type: m });
  }
  async function hash(str) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('').slice(0, 24);
  }
  function cache() { return caches.open(CACHE); }

  // ---------- Cloud (nur mit Konto) ----------
  function cloud() { return window.GH_SB_CLIENT && window.GH_USER ? { sb: window.GH_SB_CLIENT, uid: window.GH_USER.id } : null; }
  async function upload(id, blob) {
    var c = cloud(); if (!c) return;
    try { await c.sb.storage.from(BUCKET).upload(c.uid + '/' + id + '.jpg', blob, { contentType: blob.type || 'image/jpeg', upsert: true }); }
    catch (e) { console.error('Foto-Upload', e); }
  }
  async function download(id) {
    var c = cloud(); if (!c) return null;
    try { var r = await c.sb.storage.from(BUCKET).download(c.uid + '/' + id + '.jpg'); return r.error ? null : r.data; }
    catch (e) { return null; }
  }

  // Foto holen: erst vom Gerät, sonst aus der Cloud (und dann auf dem Gerät ablegen)
  async function getBlob(ref) {
    var c = await cache(), hit = await c.match(ref);
    if (hit) return hit.blob();
    var b = await download(idOf(ref));
    if (b) await c.put(ref, new Response(b, { headers: { 'Content-Type': b.type || 'image/jpeg' } }));
    return b;
  }
  window.GH_PHOTO_BLOB = getBlob;

  // ---------- Fotos aus den Gartendaten herauslösen ----------
  var busy = false, again = false, known = {};
  async function extract() {
    if (busy) { again = true; return; }
    busy = true;
    try {
      var raw = localStorage.getItem('gh2');
      if (raw && raw.indexOf('data:image/') > -1) {
        var found = raw.match(DATA_RE) || [], map = {}, c = await cache();
        for (var i = 0; i < found.length; i++) {
          var d = found[i]; if (map[d]) continue;
          if (known[d] && await c.match(known[d])) { map[d] = known[d]; continue; }
          var id = await hash(d), ref = PFX + id + '.jpg', blob = toBlob(d);
          await c.put(ref, new Response(blob, { headers: { 'Content-Type': blob.type } }));
          map[d] = known[d] = ref;
          upload(id, blob);
        }
        // Erst nach dem sicheren Ablegen ersetzen; die aktuelle Fassung lesen, falls sich inzwischen etwas geändert hat
        var now = localStorage.getItem('gh2') || '';
        var out = now.replace(DATA_RE, function (m) { return map[m] || m; });
        if (out !== now) oSet.call(localStorage, 'gh2', out);
      }
    } catch (e) { console.error('Fotos auslagern', e); }
    busy = false;
    if (again) { again = false; extract(); }
  }
  SP.setItem = function (k, v) {
    var r = oSet.apply(this, arguments);
    if (this === localStorage && k === 'gh2' && String(v).indexOf('data:image/') > -1) setTimeout(extract, 0);
    return r;
  };

  // ---------- Fotos anzeigen ----------
  // Bilder mit Verweis zeigen; ohne Service Worker (erster Start) oder wenn das Foto aus der Cloud kommt, hier nachladen
  var urls = {};
  async function hydrate(img) {
    var ref = img.getAttribute('src');
    if (!isRef(ref) || img.dataset.ghRef === ref) return;
    img.dataset.ghRef = ref;
    try {
      var u = urls[ref];
      if (!u) { var b = await getBlob(ref); if (!b) { img.alt = 'Foto wird geladen …'; img.dataset.ghRef = ''; return; } u = urls[ref] = URL.createObjectURL(b); }
      if (img.getAttribute('src') === ref) img.src = u;
    } catch (e) {}
  }
  function scan(root) {
    if (root.tagName === 'IMG') hydrate(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('img[src^="' + PFX + '"]'), hydrate);
  }
  document.addEventListener('DOMContentLoaded', function () { scan(document.body); });
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'attributes') { if (m.target.tagName === 'IMG') { delete m.target.dataset.ghRef; hydrate(m.target); } }
      else Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) scan(n); });
    });
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

  // ---------- Aufräumen: Fotos löschen, die zu keiner Pflanze mehr gehören ----------
  async function cleanup() {
    try {
      var raw = localStorage.getItem('gh2') || '', c = await cache(), keys = await c.keys();
      if (raw.indexOf('data:image/') > -1) return; // erst wenn alles ausgelagert ist
      keys.forEach(function (rq) { var p = new URL(rq.url).pathname; if (p.indexOf(PFX) === 0 && raw.indexOf(p) < 0) c.delete(rq); });
    } catch (e) {}
  }

  // Beim Start: alte Fotos aus früheren Versionen auslagern, dann aufräumen
  window.addEventListener('load', function () { extract().then(function () { setTimeout(cleanup, 4000); }); });

  // Nach der Anmeldung: Fotos, die nur auf diesem Gerät liegen, in die Cloud hochladen (einmal pro Gerät und Konto)
  window.GH_PHOTOS_SYNC = async function () {
    var c = cloud(); if (!c) return;
    scan(document.body); // Fotos, die vor der Anmeldung nicht geladen werden konnten, jetzt aus der Cloud holen
    var flag = 'gh_imgup_' + c.uid; if (localStorage.getItem(flag)) return;
    try {
      var ca = await cache(), keys = await ca.keys();
      for (var i = 0; i < keys.length; i++) {
        var p = new URL(keys[i].url).pathname; if (p.indexOf(PFX) !== 0) continue;
        var r = await ca.match(keys[i]); if (r) await upload(idOf(p), await r.blob());
      }
      oSet.call(localStorage, flag, '1');
    } catch (e) {}
  };
  // Für "Konto löschen": alle Fotos des Kontos in der Cloud entfernen
  window.GH_PHOTOS_DELETE_CLOUD = async function () {
    var c = cloud(); if (!c) return;
    for (var round = 0; round < 20; round++) {
      var r = await c.sb.storage.from(BUCKET).list(c.uid, { limit: 100 });
      if (r.error || !r.data || !r.data.length) return;
      await c.sb.storage.from(BUCKET).remove(r.data.map(function (f) { return c.uid + '/' + f.name; }));
    }
  };

  // Für die KI-Funktionen: aus einem Verweis wieder ein Bild machen (statt nur aus data:-Adressen)
  document.addEventListener('DOMContentLoaded', function () {
    var orig = window.d2b;
    if (typeof orig !== 'function') return;
    window.d2b = function (u) { return isRef(u) ? getBlob(u) : orig(u); };
  });
})();
