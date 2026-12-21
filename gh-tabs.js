// Zwei offene Fenster (z. B. Browser und installierte App) teilen sich denselben Speicher.
// Jedes Fenster hält die Daten aber im Arbeitsspeicher und würde beim Sichern überschreiben,
// was das andere inzwischen eingetragen hat. Diese Datei verhindert das.
// Muss vor allen anderen Skripten laden, damit sie jeden Schreibzugriff dieses Fensters mitbekommt.
(function () {
  var KEYS = ['gh2', 'gb', 'gs', 'gt', 'gfd', 'gset', 'gchat'];
  var seen = {}, reloading = false, SP = Storage.prototype, oSet = SP.setItem, oDel = SP.removeItem;
  try { KEYS.forEach(function (k) { seen[k] = localStorage.getItem(k); }); } catch (e) { return; }

  function changedElsewhere(k) { return localStorage.getItem(k) !== seen[k]; }
  function reload(wait) {
    if (reloading) return;
    reloading = true;
    setTimeout(function () { location.reload(); }, wait);
  }
  // true = dieser Schreibzugriff würde Neueres aus einem anderen Fenster überschreiben
  function blocked(store, k) {
    if (store !== localStorage || KEYS.indexOf(k) < 0) return false;
    if (!reloading && !changedElsewhere(k)) return false;
    if (!reloading && window.toast) window.toast('In einem anderen Fenster wurde etwas geändert. Bitte versuchen Sie es gleich noch einmal.');
    reload(1500);
    return true;
  }
  SP.setItem = function (k, v) {
    if (blocked(this, k)) return;
    oSet.apply(this, arguments);
    if (this === localStorage && k in seen) seen[k] = String(v);
  };
  SP.removeItem = function (k) {
    if (blocked(this, k)) return;
    oDel.apply(this, arguments);
    if (this === localStorage && k in seen) seen[k] = null;
  };

  // Beim Zurückkommen in dieses Fenster gleich den neuen Stand laden
  function check() { if (!document.hidden && KEYS.some(changedElsewhere)) reload(0); }
  document.addEventListener('visibilitychange', check);
  window.addEventListener('focus', check);
})();
