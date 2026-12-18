// Startseite: Begrüßung, dann eine Karte "Diese Woche" mit den nächsten 1–2 Aufgaben zum Abhaken
// und dem Tipp der Woche darunter, dann vier Kacheln (Foto, Erfolge, Einkaufszettel, Gartenplan).
// Die Galerie ist unten in der Leiste erreichbar.
(function () {
  'use strict';
  var H = document.getElementById('home'); if (!H) return;
  function $(i) { return document.getElementById(i); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var hero = H.querySelector('.hero'), tip = $('htip'), grid = H.querySelector('.grid');
  var foto = H.querySelector('label.tile.t1'), shop = $('bGarten2'), plan = $('bGarten3');
  var gal = Array.prototype.filter.call(H.querySelectorAll('.grid .tile'), function (t) { return /Galerie und Erfolge/.test(t.textContent); })[0];
  if (!hero || !grid || !foto || !shop || !plan) return;

  var css = el('style');
  css.textContent =
    '.hero.gh-hero2{padding:14px 2px 0!important;margin:0 0 14px!important}' +
    '.hero.gh-hero2 h1#hgreet{font-size:32px!important;max-width:100%!important}' +
    '.hero.gh-hero2 p{margin:4px 0 0!important}' +
    '.hero.gh-hero2>.gh-art{display:none}' +
    // Karte "Diese Woche" mit Tipp
    '.gh-today{background:var(--card);border:1px solid var(--bd);border-radius:22px;box-shadow:var(--sh);margin:0 0 14px;overflow:hidden}' +
    '.gh-today .gpl-today{background:none!important;border:0!important;box-shadow:none!important;margin:0!important;border-radius:0!important;padding:16px 18px 10px!important}' +
    '.gh-today .gpl-today .gpl-task:nth-of-type(n+3){display:none}' +
    '@media (max-height:740px){.gh-today .gpl-today .gpl-task:nth-of-type(n+2){display:none}}' +
    '.gh-today .gpl-today>button{all:unset;cursor:pointer;display:inline-block;margin:4px 0 4px;color:var(--gr);font-weight:700;font-size:16px}.gh-today .gpl-today>button::after{content:" →"}' +
    '.gh-tipf{position:relative;border-top:1px solid var(--bd);background:color-mix(in srgb,var(--brass-soft) 45%,transparent);padding:12px 18px 14px}' +
    '.gh-tipf>small{display:block;font-family:var(--sans);font-size:12.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--brass);margin-bottom:2px}' +
    '.gh-tipf #htip{all:unset;display:block;font-size:16px;line-height:1.45;color:var(--tx)}' +
    '.gh-tipf.gh-empty{display:none}' +
    // Kacheln
    '#home .grid.gh-kgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 14px}' +
    '#home .gh-kgrid .tile{min-height:118px;margin:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;text-align:left}' +
    '#home .gh-kgrid .tile .em{margin:0 0 auto}' +
    '#home .gh-kgrid .tile.gh-pro:not(.gh-erf){grid-column:1/-1;min-height:0}' +
    '#home .gh-kgrid .tile.gh-erf{display:flex!important}' +
    '.gh-erf .gh-ebar{width:100%;height:6px;border-radius:3px;background:var(--bd);margin-top:8px;overflow:hidden}.gh-erf .gh-ebar i{display:block;height:100%;background:var(--brass);border-radius:3px}' +
    // Leiste unten: Start in der Mitte, hervorgehoben
    '#nav button[data-s="home"] i{width:46px;height:46px;margin:-22px auto 2px;border-radius:50%;background:var(--h1,#1f4d3a);color:#f2dfb6;box-shadow:0 6px 16px -6px rgba(20,35,28,.55);border:3px solid var(--card)}' +
    '#nav button[data-s="home"].on{background:none;color:var(--gr)}' +
    '#nav button{font-size:12px}' +
    '.sunm #nav button[data-s="home"] i{background:#000;color:#fff;border-color:#fff}' +
    '.sunm .gh-today{background:#fff!important;border:3px solid #000;box-shadow:none}.sunm .gh-tipf{background:#fff}.sunm .gh-tipf #htip,.sunm .gh-tipf>small{color:#000!important}';
  document.head.append(css);

  // Karte "Diese Woche" + Tipp
  var box = el('div', 'gh-today'), foot = el('div', 'gh-tipf');
  foot.append(el('small', null, 'Tipp der Woche'));
  if (tip) foot.append(tip);
  box.append(foot);
  hero.after(box);
  function tipCheck() { var e = !tip || !tip.textContent.trim(); if (foot.classList.contains('gh-empty') !== e) foot.classList.toggle('gh-empty', e); }
  tipCheck(); if (tip) new MutationObserver(tipCheck).observe(tip, { childList: true, characterData: true, subtree: true });
  function place() { var t = H.querySelector('.gpl-today'); if (t && t.parentNode !== box) box.prepend(t); }
  place();

  // Erfolge-Kachel (aus der bisherigen Kachel "Galerie und Erfolge")
  var erf = null;
  if (gal) {
    var sm = gal.querySelector('small') || el('small');
    erf = gal; erf.className = 'tile t5 gh-erf'; erf.textContent = '';
    var em = el('span', 'em'); em.innerHTML = window.GH_SVG ? window.GH_SVG('trophy') : '🏆';
    var bar = el('div', 'gh-ebar'), bi = el('i'); bar.append(bi);
    erf.append(em, document.createTextNode('Erfolge'), sm, bar);
    erf.onclick = function () { if (window.GH_GAL) window.GH_GAL('e'); };
    var fill = function () { var s = window.GH_STARS && window.GH_STARS(); if (s) bi.style.width = Math.max(4, Math.min(100, Math.round(100 * s.n / s.lvl[2]))) + '%'; };
    fill(); new MutationObserver(fill).observe(sm, { childList: true, characterData: true, subtree: true });
  }

  // Vier Kacheln: Foto, Erfolge / Einkaufszettel, Gartenplan
  grid.classList.add('gh-kgrid');
  [foto, shop, plan].forEach(function (t) { t.classList.remove('wide'); });
  grid.prepend.apply(grid, [foto].concat(erf ? [erf] : []).concat([shop, plan]));
  box.after(grid);

  new MutationObserver(function () { setTimeout(place, 0); }).observe(H, { childList: true });
})();
