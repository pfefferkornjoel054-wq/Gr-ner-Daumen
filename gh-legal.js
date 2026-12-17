// Kontaktdaten für Impressum, Datenschutz und Meldungen. NUR HIER eintragen, die Seiten holen sich die Werte von hier.
(function () {
  var C = window.GH_CONTACT = {
    name: '[Vor- und Nachname]',
    adresse: '[Straße Hausnummer, PLZ Ort, Österreich]',
    mail: '[E-Mail-Adresse]',
    gewerbe: 'Freies Gewerbe: Dienstleistungen in der automatischen Datenverarbeitung und Informationstechnik',
    sitz: '[Gemeinde], Vorarlberg',
    uid: '',
    region: '[Region der Supabase-Datenbank, z. B. Frankfurt]'
  };
  var ok = function (v) { return v && v.charAt(0) !== '['; };
  window.GH_CONTACT_OK = ok(C.mail);

  // Seiten: <span data-gh="mail"> füllen
  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-gh]'), function (n) {
      var k = n.getAttribute('data-gh'), v = C[k] || '';
      if (!v) { var row = n.closest('[data-opt]'); if (row) row.remove(); else n.textContent = ''; return; }
      if (k === 'mail' && ok(v)) { var a = document.createElement('a'); a.href = 'mailto:' + v; a.textContent = v; n.textContent = ''; n.append(a); } else n.textContent = v;
      if (!ok(v)) n.classList.add('todo');
    });
  });

  // KI-Antwort melden (Pflicht bei KI-Inhalten in Google Play): öffnet eine vorbereitete E-Mail
  window.GH_REPORT = function (text) {
    var body = 'Ich melde diese Antwort der KI in der Gartenhelfer-App:\n\n"' + String(text || '').slice(0, 900) + '"\n\nWas ist falsch oder unpassend?\n\n';
    var to = ok(C.mail) ? C.mail : '';
    location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('KI-Antwort melden') + '&body=' + encodeURIComponent(body);
  };

  // Links für Einstellungen
  window.GH_LEGAL_LINKS = function (el) {
    var row = el('div', null, 'gh-legal');
    [['Datenschutz', '/datenschutz.html'], ['Impressum', '/impressum.html']].forEach(function (a) {
      var l = el('a', a[0]); l.href = a[1]; l.target = '_blank'; l.rel = 'noopener'; row.append(l);
    });
    return row;
  };
})();
