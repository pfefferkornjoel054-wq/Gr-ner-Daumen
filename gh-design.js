// Neues Handy-Layout: obere Leiste mit Seitentitel (statt schwebender Knöpfe) und 5 Reiter unten.
// Wird als letztes Skript geladen, damit alles andere schon aufgebaut ist.
(function () {
  var main = document.querySelector('main');
  if (!main) return;
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }

  // ---------- Obere Leiste ----------
  var TITLES = {
    'home': ['🌿 Gartenhelfer', ''], 'ask-s': ['💬 Chat', 'Fragen an den Gartenhelfer'], 'woche-s': ['📅 Plan', 'Was ist wann zu tun?'],
    'garten-s': ['🌱 Mein Garten', 'Pflanzen und Beete'], 'shop-s': ['🛒 Einkaufszettel', 'Was fehlt noch?'], 'foto-s': ['📷 Foto-Check', ''],
    'set-s': ['⚙️ Einstellungen', ''], 'kal-s': ['📆 Kalender', ''], 'gal-s': ['🖼 Galerie', '']
  };
  var top = el('header'); top.id = 'topbar';
  var tt = el('div', null, 'tt'); top.append(tt);
  document.body.insertBefore(top, main);
  ['sunbtn', 'gear'].forEach(function (id) { var b = $(id); if (b) top.append(b); });

  function title(id) {
    var t = TITLES[id] || TITLES.home;
    tt.textContent = '';
    tt.append(document.createTextNode(t[0]));
    if (t[1]) tt.append(el('small', t[1]));
  }

  // ---------- Reiter unten ----------
  var nav = $('nav');
  if (nav) {
    nav.textContent = '';
    var TABS = [
      ['🏠', 'Start', 'home', function () { window.show('home'); }],
      ['🌱', 'Garten', 'garten-s', function () { var b = $('bGarten'); if (b) b.click(); else window.show('garten-s'); }],
      ['📅', 'Plan', 'woche-s', function () { var b = $('bWoche'); if (b) b.click(); else window.show('woche-s'); }],
      ['🛒', 'Liste', 'shop-s', function () { if (window.GH_SHOP) window.GH_SHOP.open(); else window.show('shop-s'); }],
      ['💬', 'Chat', 'ask-s', function () { var b = $('bAsk'); if (b) b.click(); else window.show('ask-s'); }]
    ];
    TABS.forEach(function (t) {
      var b = el('button'); b.type = 'button'; b.append(el('i', t[0]), t[1]); b.onclick = t[3]; b.dataset.s = t[2]; nav.append(b);
    });
  }
  var OWN = { 'home': 'home', 'garten-s': 'garten-s', 'gal-s': 'garten-s', 'woche-s': 'woche-s', 'kal-s': 'woche-s', 'shop-s': 'shop-s', 'ask-s': 'ask-s' };
  function sync(id) {
    title(id);
    if (!nav) return;
    Array.prototype.forEach.call(nav.children, function (b) { b.classList.toggle('on', OWN[id] === b.dataset.s); });
  }
  var show0 = window.show;
  window.show = function (id) { show0.apply(this, arguments); sync(id); };
  window.navAct = function () {};
  sync('home');
})();
