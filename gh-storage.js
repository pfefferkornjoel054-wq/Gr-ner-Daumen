// Warnt, wenn der Speicher auf dem Gerät voll ist. Vorher schlug das Speichern dann still fehl
// und neue Pflanzen, Fotos oder Aufgaben gingen beim nächsten Öffnen verloren.
(function () {
  var SP = Storage.prototype, orig = SP.setItem, lastWarn = 0;
  function full(e) { return e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014); }
  function warn() {
    if (Date.now() - lastWarn < 60000) return; lastWarn = Date.now();
    var msg = 'Der Speicher auf diesem Gerät ist voll. Ihre letzte Änderung wurde nicht gespeichert. Bitte löschen Sie ein paar alte Fotos in der Galerie.';
    if (typeof window.toast === 'function') window.toast(msg); else alert(msg);
  }
  SP.setItem = function () {
    try { return orig.apply(this, arguments); }
    catch (e) { if (this === window.localStorage && full(e)) warn(); throw e; }
  };
})();
