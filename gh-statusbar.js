// Färbt Statusleiste (oben) und Fensterrand des Handys genau in der Farbe der Kopfleiste,
// auch bei Dunkelmodus, Sonnen-Kontrast und anderer Farbwahl.
(function () {
  // Die festen Farben aus index.html gelten nur bis hierher; ab jetzt eine Farbe, die immer zur Kopfleiste passt.
  Array.prototype.forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) { m.remove(); });
  var meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta);
  function upd() {
    var t = document.getElementById('topbar') || document.body;
    var c = getComputedStyle(t).backgroundColor;
    if (!c || /rgba\(0, 0, 0, 0\)|transparent/.test(c)) c = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#e8ece7';
    if (meta.content !== c) meta.content = c;
  }
  var tm = 0; function later() { clearTimeout(tm); tm = setTimeout(upd, 30); }
  upd(); window.addEventListener('load', upd);
  var mo = new MutationObserver(later);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  if (window.matchMedia) { var mq = matchMedia('(prefers-color-scheme: dark)'); (mq.addEventListener ? mq.addEventListener('change', later) : mq.addListener(later)); }
})();
