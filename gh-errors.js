// Schickt unerwartete Fehler der App an den eigenen Server (/api/log), damit sie im Vercel-Protokoll
// sichtbar werden. Höchstens 5 pro Sitzung, jeder Fehler nur einmal, ohne persönliche Daten.
(function () {
  var sent = {}, n = 0, VER = 'gh-v10';
  function own(src) { return !src || src.indexOf(location.origin) === 0 || src.charAt(0) === '/'; }
  function report(msg, src, line, col, stack) {
    try {
      msg = String(msg || '').slice(0, 300);
      if (!msg || n >= 5 || !own(src)) return;
      if (/ResizeObserver loop|Script error\.?$|extension:\/\//.test(msg + ' ' + (stack || ''))) return;
      var key = msg + '|' + src + '|' + line; if (sent[key]) return; sent[key] = 1; n++;
      var page = (document.querySelector('main > section:not(.hide)') || {}).id || '';
      var body = JSON.stringify({ msg: msg, src: String(src || '').replace(location.origin, ''), line: line, col: col, stack: String(stack || '').replace(new RegExp(location.origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '').slice(0, 800), page: page, ver: VER });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/log', new Blob([body], { type: 'application/json' }));
      else fetch('/api/log', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
    } catch (e) {}
  }
  window.addEventListener('error', function (e) { if (e.message) report(e.message, e.filename, e.lineno, e.colno, e.error && e.error.stack); });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason; if (r && r.limit) return; // Tageslimit der KI ist kein Fehler
    report(r && r.message ? r.message : String(r), location.href, 0, 0, r && r.stack);
  });
})();
