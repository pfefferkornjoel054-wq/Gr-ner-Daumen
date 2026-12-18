// Startseite: Begrüßung, darunter eine Karte, in der sich Tipp der Woche und die nächsten 1–2 Aufgaben abwechseln, dann vier Kacheln (Foto, Erfolge, Einkaufszettel, Gartenplan).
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
    // Wechselnde Karte: Tipp der Woche <-> Aufgaben
    '.gh-rot{position:relative;background:var(--card);border:1px solid var(--bd);border-radius:22px;box-shadow:var(--sh);margin:0 0 14px;overflow:hidden}' +
    '.gh-rot .gh-panes{display:grid}' +
    '.gh-rot .gh-pane{grid-area:1/1;transition:opacity .6s ease,transform .6s ease;opacity:0;transform:translateX(14px);visibility:hidden;align-self:center}' +
    '.gh-rot .gh-pane.on{opacity:1;transform:none;visibility:visible}' +
    '@media (prefers-reduced-motion:reduce){.gh-rot .gh-pane{transition:none}}' +
    '.gh-ptip{position:relative;padding:18px 118px 18px 18px;min-height:120px}' +
    '.gh-ptip>small,.gh-rot .gpl-thd h3{display:block;font-family:var(--sans);font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--brass);margin:0 0 6px}' +
    '.gh-ptip #htip{all:unset;display:block;font-family:var(--serif);font-size:19px;line-height:1.35;color:var(--tx)}' +
    '.gh-ptip .gh-art{position:absolute!important;right:-26px;top:-12px;left:auto!important;transform:scale(.7);transform-origin:top right;pointer-events:none}' +
    '.gh-rot .gpl-today{background:none!important;border:0!important;box-shadow:none!important;margin:0!important;border-radius:0!important;padding:16px 18px 8px!important}' +
    '.gh-rot .gpl-thd{align-items:baseline}.gh-rot .gpl-thd h3{margin:0}' +
    '.gh-rot .gpl-today .gpl-task:nth-of-type(n+3){display:none}' +
    '@media (max-height:740px){.gh-rot .gpl-today .gpl-task:nth-of-type(n+2){display:none}}' +
    '.gh-rot .gpl-today>button.small{all:unset;cursor:pointer;display:inline-block;margin:4px 0 2px;color:var(--gr);font-weight:700;font-size:16px}.gh-rot .gpl-today>button.small::after{content:" →"}' +
    '.gh-dots{display:flex;justify-content:center;gap:4px;padding:0 0 8px}' +
    '.gh-dots button{all:unset;cursor:pointer;width:28px;height:20px;display:grid;place-items:center}' +
    '.gh-dots button i{width:8px;height:8px;border-radius:4px;background:var(--bd);transition:width .3s,background .3s}' +
    '.gh-dots button.on i{width:22px;background:var(--brass)}' +
    '.gh-rot.gh-one .gh-dots{display:none}' +
    '.sunm .gh-rot{background:#fff!important;border:3px solid #000;box-shadow:none}.sunm .gh-ptip #htip,.sunm .gh-ptip>small{color:#000!important}' +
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
    '';
  document.head.append(css);

  // Wechselnde Karte unter der Begrüßung: Tipp der Woche und Aufgaben (1–2, je nach Platz) wechseln sich ab
  var box = el('div', 'gh-rot'), panes = el('div', 'gh-panes'), pTip = el('div', 'gh-pane gh-ptip'), pTask = el('div', 'gh-pane gh-ptask'), dots = el('div', 'gh-dots');
  pTip.append(el('small', null, 'Tipp der Woche'));
  if (tip) pTip.append(tip);
  var art = hero.querySelector('.gh-art'); if (art) pTip.append(art);
  panes.append(pTip, pTask); box.append(panes, dots);
  hero.after(box);
  var cur = 0, PANES = [pTask, pTip], NAMES = ['Aufgaben', 'Tipp der Woche'], tm = 0, pauseUntil = 0;
  NAMES.forEach(function (n, i) { var d = el('button'); d.type = 'button'; d.setAttribute('aria-label', n); d.append(el('i')); d.onclick = function () { pauseUntil = Date.now() + 20000; go(i); }; dots.append(d); });
  function avail() {
    var t = pTask.querySelector('.gpl-today'), tasks = !!(t && t.querySelector('.gpl-task, button:not(.small)'));
    var tp = !!(tip && tip.textContent.trim());
    return [tasks, tp];
  }
  function go(i) {
    var a = avail();
    if (!a[i]) i = a[0] ? 0 : 1;
    cur = i;
    PANES.forEach(function (p, j) { if (p.classList.contains('on') !== (j === i)) p.classList.toggle('on', j === i); p.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
    Array.prototype.forEach.call(dots.children, function (d, j) { if (d.classList.contains('on') !== (j === i)) d.classList.toggle('on', j === i); });
    var one = !(a[0] && a[1]); if (box.classList.contains('gh-one') !== one) box.classList.toggle('gh-one', one);
  }
  function tick() { if (Date.now() >= pauseUntil && !document.hidden && box.offsetParent) go(cur ? 0 : 1); }
  tm = setInterval(tick, 7000);
  // Beim Antippen oder Abhaken nicht weiterblättern, damit man in Ruhe lesen und abhaken kann
  ['pointerdown', 'focusin', 'change'].forEach(function (ev) { box.addEventListener(ev, function () { pauseUntil = Date.now() + 20000; }); });
  var sx = null;
  box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) { pauseUntil = Date.now() + 20000; go(cur ? 0 : 1); } });
  function place() { var t = H.querySelector('.gpl-today'); if (t && t.parentNode !== pTask) pTask.append(t); go(cur); }
  place();
  if (tip) new MutationObserver(function () { go(cur); }).observe(tip, { childList: true, characterData: true, subtree: true });
  new MutationObserver(function () { setTimeout(function () { go(cur); }, 0); }).observe(pTask, { childList: true, subtree: true });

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
