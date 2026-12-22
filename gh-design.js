// Neues Handy-Layout: obere Leiste mit Seitentitel (statt schwebender Knöpfe) und 5 Reiter unten.
// Wird als letztes Skript geladen, damit alles andere schon aufgebaut ist.
(function () {
  var main = document.querySelector('main');
  if (!main) return;
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }

  // ---------- Obere Leiste ----------
  var TITLES = {
    'home': ['Gartenhelfer', ''], 'ask-s': ['Chat', 'Fragen an den Gartenhelfer'], 'woche-s': ['Plan', 'Was ist wann zu tun?'],
    'garten-s': ['Mein Garten', 'Pflanzen und Beete'], 'shop-s': ['Einkaufszettel', 'Was fehlt noch?'], 'foto-s': ['Foto-Check', ''],
    'set-s': ['Einstellungen', ''], 'gal-s': ['Galerie', '']
  };
  // Feine Linien-Icons statt Emojis
  var P = {
    home: '<path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v11.5h13V9"/><path d="M10 20.5v-5.5h4v5.5"/>',
    leaf: '<path d="M12 21v-9"/><path d="M12 12C12 7 8.5 4 4 4c0 5 3.2 8 8 8Z"/><path d="M12 15c0-4.2 3.2-7 8-7 0 4.2-3.2 7-8 7Z"/>',
    plan: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',
    list: '<path d="M10 6.5h10M10 12h10M10 17.5h10"/><path d="m3.8 6.5 1.3 1.3L7.5 5.3M3.8 12l1.3 1.3 2.4-2.5M3.8 17.5l1.3 1.3 2.4-2.5"/>',
    chat: '<path d="M4.5 5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5.5 4V6a1 1 0 0 1 1-1Z"/><path d="M8.5 10.5h7"/>',
    camera: '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3a.5.5 0 0 1 .5.5v10a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V9a.5.5 0 0 1 .5-.5Z"/><circle cx="12" cy="13.5" r="3.5"/>',
    map: '<path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2Z"/><path d="M9 4.5v13M15 6.5v13"/>',
    gallery: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m4 17.5 5-4.5 4 3.5 3-2.5 4.5 3.5"/>',
    settings: '<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2"/><circle cx="9" cy="16.5" r="2"/>',
    trophy: '<path d="M8 4.5h8v5a4 4 0 0 1-8 0Z"/><path d="M8 6.5H5.5a2.5 2.5 0 0 0 2.6 3.4M16 6.5h2.5a2.5 2.5 0 0 1-2.6 3.4"/><path d="M12 13.5v3.5M8.5 20h7M9.5 20l.5-3h4l.5 3"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'
  };
  function svg(n) { return '<svg class="ghi-svg" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>'; }
  window.GH_SVG = svg;
  var gr = $('gear'); if (gr) gr.innerHTML = svg('settings');
  var sn = $('sunbtn'); if (sn) sn.innerHTML = svg('sun');
  var top = el('header'); top.id = 'topbar';
  var tt = el('div', null, 'tt'); top.append(tt);
  document.body.insertBefore(top, main);
  ['sunbtn', 'gear'].forEach(function (id) { var b = $(id); if (b) top.append(b); });

  // Startseite: Begrüßung nach Tageszeit, mit Namen, wenn einer eingetragen ist
  function greeting() {
    var hour = new Date().getHours(), name = window.GH_SET ? window.GH_SET.values.name : '';
    return (hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend') + (name ? ', ' + name : '') + '!';
  }
  var shown = 'home';
  function title(id) {
    shown = id;
    var t = id === 'home' ? [greeting(), ''] : TITLES[id] || TITLES.home;
    tt.textContent = '';
    var b = el('b', t[0], id === 'home' ? 'greet' : ''); b.setAttribute('role', 'heading'); b.setAttribute('aria-level', '1'); tt.append(b);
    if (t[1]) tt.append(el('small', t[1]));
  }

  // ---------- Reiter unten ----------
  var nav = $('nav');
  if (nav) {
    nav.textContent = '';
    // Fünf Reiter, Start in der Mitte
    var TABS = [
      ['leaf', 'Garten', 'garten-s', function () { window.GH_GO.garten(); }],
      ['plan', 'Plan', 'woche-s', function () { window.GH_GO.woche(); }],
      ['home', 'Start', 'home', function () { window.show('home'); }],
      ['chat', 'Chat', 'ask-s', function () { window.GH_GO.chat(); }],
      ['gallery', 'Galerie', 'gal-s', function () { window.GH_GO.galerie(); }]
    ];
    TABS.forEach(function (t) {
      var b = el('button'); b.type = 'button'; var ic = el('i'); ic.innerHTML = svg(t[0]); b.append(ic, t[1]); b.onclick = t[3]; b.dataset.s = t[2]; nav.append(b);
    });
  }
  var OWN = { 'home': 'home', 'garten-s': 'garten-s', 'gal-s': 'gal-s', 'woche-s': 'woche-s', 'shop-s': 'home', 'ask-s': 'ask-s' };
  function sync(id) {
    title(id);
    if (!nav) return;
    Array.prototype.forEach.call(nav.children, function (b) { b.classList.toggle('on', OWN[id] === b.dataset.s); });
  }
  var show0 = window.show;
  window.show = function (id) { show0.apply(this, arguments); sync(id); };
  function refresh() { if (shown === 'home' && !document.hidden) title('home'); }
  window.addEventListener('gh-change', refresh);
  document.addEventListener('visibilitychange', refresh); // abends steht sonst noch die Begrüßung vom Morgen da
  window.navAct = function () {};
  sync('home');
})();
