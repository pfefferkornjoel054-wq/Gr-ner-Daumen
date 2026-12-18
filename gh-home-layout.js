// Startseite "Kacheln": Begrüßung, darunter der Tipp der Woche, dann vier gleich große Kacheln
// (Foto machen, Diese Woche mit Zahl der offenen Aufgaben, Einkaufszettel, Gartenplan).
// Leiste unten: Garten, Plan, Start (Mitte), Chat, Galerie (mit Erfolgen).
(function () {
  'use strict';
  var H = document.getElementById('home'); if (!H) return;
  function $(i) { return document.getElementById(i); }
  function el(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
  var hero = H.querySelector('.hero'), tip = $('htip'), grid = H.querySelector('.grid');
  var foto = H.querySelector('label.tile.t1'), week = $('bWoche'), shop = $('bGarten2'), plan = $('bGarten3');
  // Galerie und Erfolge sind unten in der Leiste; die alte Kachel dafür ausblenden
  Array.prototype.forEach.call(H.querySelectorAll('.grid .tile'), function (t) { if (/Galerie und Erfolge/.test(t.textContent)) t.classList.add('gh-galt'); });
  if (!hero || !grid || !foto || !week || !shop || !plan) return;

  var css = el('style');
  css.textContent =
    '.hero.gh-hero2{padding:14px 2px 0!important;margin:0 0 14px!important}' +
    '.hero.gh-hero2 h1#hgreet{font-size:32px!important;max-width:100%!important}' +
    '.hero.gh-hero2 p{margin:4px 0 0!important}' +
    '.hero.gh-hero2>.gh-art{display:none}' +
    '#home .grid.gh-kgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 14px}' +
    '#home .gh-kgrid .tile{min-height:150px;margin:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;text-align:left}' +
    '#home .gh-kgrid .tile .em{margin:0 0 auto}' +
    '#home .gh-kgrid .tile.gh-pro{grid-column:1/-1;min-height:0}' +
    '#home .gh-kgrid #bWoche{display:flex}' +
    '.gh-kbadge{position:absolute;top:16px;right:16px;min-width:30px;height:30px;border-radius:15px;padding:0 9px;background:var(--brass);color:#fff;font-family:var(--sans);font-weight:700;font-size:15px;display:grid;place-items:center}' +
    '.gh-kbadge:empty{display:none}' +
    '.gh-ktip{position:relative;overflow:hidden;background:var(--card);border:1px solid var(--bd);border-radius:22px;padding:18px 118px 18px 18px;box-shadow:var(--sh);min-height:120px;margin:0 0 14px}' +
    '.gh-ktip>small{display:block;font-family:var(--sans);font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--brass);margin-bottom:6px}' +
    '.gh-ktip #htip{all:unset;display:block;font-family:var(--serif);font-size:19px;line-height:1.35;color:var(--tx)}' +
    '.gh-ktip .gh-art{position:absolute!important;right:-26px;top:-12px;left:auto!important;transform:scale(.7);transform-origin:top right;pointer-events:none}' +
    '.gh-ktip.gh-empty{display:none}' +
    '#home .gpl-today.gh-khide{display:none}' +
    '.sunm .gh-ktip{background:#fff!important;border:3px solid #000;box-shadow:none}.sunm .gh-ktip #htip,.sunm .gh-ktip>small{color:#000!important}' +
    '.sunm .gh-kbadge{background:#000}' +
    '#nav button[data-s="home"] i{width:46px;height:46px;margin:-22px auto 2px;border-radius:50%;background:var(--h1,#1f4d3a);color:#f2dfb6;box-shadow:0 6px 16px -6px rgba(20,35,28,.55);border:3px solid var(--card)}' +
    '#nav button[data-s="home"].on{background:none;color:var(--gr)}' +
    '#nav button{font-size:12px}' +
    '.sunm #nav button[data-s="home"] i{background:#000;color:#fff;border-color:#fff}' +
    '#home .tile.gh-galt{display:none!important}' +
    '@media (max-width:360px){#home .gh-kgrid .tile{min-height:132px}.gh-ktip{padding-right:96px}}';
  document.head.append(css);

  // Tipp der Woche direkt unter die Begrüßung
  var card = el('div', 'gh-ktip'), lab = el('small'); lab.textContent = 'Tipp der Woche';
  card.append(lab);
  if (tip) card.append(tip);
  var art = hero.querySelector('.gh-art'); if (art) card.append(art);
  hero.after(card);
  function tipCheck() { card.classList.toggle('gh-empty', !tip || !tip.textContent.trim()); }
  tipCheck(); if (tip) new MutationObserver(tipCheck).observe(tip, { childList: true, characterData: true, subtree: true });

  // Vier Kacheln
  grid.classList.add('gh-kgrid');
  foto.classList.remove('wide'); week.classList.remove('gpl-dup', 'wide'); shop.classList.remove('wide'); plan.classList.remove('wide');
  var em = week.querySelector('.em'); if (em && window.GH_SVG) em.innerHTML = window.GH_SVG('plan');
  var badge = el('span', 'gh-kbadge'); week.append(badge);
  grid.prepend(foto, week, shop, plan);
  card.after(grid);

  // Zahl der offenen Aufgaben; die Wochenkarte nur zeigen, solange noch keine Pflanze eingetragen ist
  function sync() {
    var t = H.querySelector('.gpl-today');
    if (!t) return;
    var open = t.querySelectorAll('.gpl-task input[type=checkbox]:not(:checked)').length;
    var more = /Alle (\d+)/.exec(t.textContent);
    if (more) open = Math.max(open, +more[1]);
    var bt = open ? String(open) : ''; if (badge.textContent !== bt) badge.textContent = bt;
    var empty = !t.querySelector('.gpl-task') && !!t.querySelector('button:not(.small)');
    if (t.classList.contains('gh-khide') === empty) t.classList.toggle('gh-khide', !empty);
    if (empty && t.previousElementSibling !== grid) grid.after(t);
  }
  sync();
  new MutationObserver(function () { setTimeout(sync, 0); }).observe(H, { childList: true, subtree: true });
  H.addEventListener('change', function () { setTimeout(sync, 0); });
})();
