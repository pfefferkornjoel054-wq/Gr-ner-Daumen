// Gartenhelfer – einfache Bedienung: Profi-Optionen nur auf Wunsch, Einführung beim ersten Start.
(function () {
  'use strict';
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  function isPro() { return localStorage.getItem('gpro') === '1'; }
  function apply() { document.body.classList.toggle('gh-simple', !isPro()); }
  apply();

  // ---------- Profi-Optionen markieren (Priorität, Aufwand, Sortieren, freie Tage) ----------
  var PRO = /^(?:[🔴🟡🟢]\s*)?Prio|Aufwand|^⇅|Frei & Pläne|^Sortieren|schätzen|Kalender öffnen|Ideen der KI|^⏭/;
  function tag(root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('button,select'), function (e) {
      if (e.classList.contains('gh-pro')) return;
      var t = e.tagName === 'SELECT' ? (e.options[0] ? e.options[0].textContent : '') : e.textContent.trim();
      if (PRO.test(t)) e.classList.add('gh-pro');
    });
    Array.prototype.forEach.call(root.querySelectorAll('.note'), function (n) {
      if (/^Bis wann\?/.test(n.textContent) && !n.classList.contains('gh-pro')) { n.classList.add('gh-pro'); var nx = n.nextElementSibling; if (nx && nx.tagName === 'INPUT') nx.classList.add('gh-pro'); }
      if (/^Woche überspringen/.test(n.textContent)) n.classList.add('gh-pro');
    });
  }
  // Einstellungen: nur das Wichtigste in der einfachen Bedienung
  ['g_col', 'g_fnt', 'g_lh', 'g_hero'].forEach(function (id) { var e = $(id); if (!e) return; e.classList.add('gh-pro'); var b = e.previousElementSibling; if (b && b.tagName === 'B') b.classList.add('gh-pro'); });
  ['g_rem', 'g_rate'].forEach(function (id) { var e = $(id), c = e && e.closest('.card'); if (c && id === 'g_rem') c.classList.add('gh-pro'); if (e && id === 'g_rate') { e.classList.add('gh-pro'); if (e.previousElementSibling) e.previousElementSibling.classList.add('gh-pro'); } });
  Array.prototype.forEach.call(document.querySelectorAll('#home .tile'), function (t) { if (/Galerie/.test(t.textContent)) t.classList.add('gh-pro'); });
  ['plan2', 'woche-s', 'garten-s', 'liste'].forEach(function (id) {
    var r = $(id); if (!r) return; tag(r);
    new MutationObserver(function () { tag(r); }).observe(r, { childList: true, subtree: true });
  });

  // ---------- Wahl der Bedienung ----------
  function setPro(on) { try { localStorage.setItem('gpro', on ? '1' : '0'); } catch (e) {} apply(); if (window.render) window.render(); try { window.dispatchEvent(new Event('gh-mode')); } catch (e) {} }
  function modePicker(onPick) {
    var w = el('div', null, 'gh-modes');
    [[false, 'Einfach', 'Das Wichtigste, groß und übersichtlich: Foto, Aufgaben der Woche, Garten und Chat.'],
     [true, 'Profi', 'Zusätzlich Priorität und Aufwand, Sortieren, freie Tage, Wochen überspringen, Galerie, Wände zeichnen, Plangröße und mehr Aussehen-Einstellungen.']].forEach(function (m) {
      var b = el('button', null, 'gh-mode' + (isPro() === m[0] ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', isPro() === m[0] ? 'true' : 'false');
      b.append(el('b', m[1]), el('small', m[2]));
      b.onclick = function () { setPro(m[0]); Array.prototype.forEach.call(w.children, function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); if (onPick) onPick(); else if (window.toast) window.toast(m[0] ? 'Profi-Bedienung ist an' : 'Einfache Bedienung ist an'); };
      w.append(b);
    });
    return w;
  }
  window.GH_MODEPICKER = modePicker;

  // ---------- Einstellungen: Bedienung und Einführung ----------
  var S = $('set-s');
  if (S) {
    var c = el('div', null, 'card gh-setx');
    c.append(el('h3', 'Bedienung'), el('p', 'Wie möchten Sie die App nutzen? Sie können jederzeit wechseln.', 'note'));
    c.append(modePicker());
    var tb = el('button', 'Einführung noch einmal ansehen', 'alt'); tb.type = 'button'; tb.onclick = function () { window.show('home'); tutorial(); };
    c.append(tb);
    var h2 = S.querySelector('h2'), back = S.querySelector('.back'), ref = h2 || back; if (ref) ref.after(c); else S.prepend(c);
  }

  // ---------- Einführung ----------
  var IC = {
    camera: '<path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3a.5.5 0 0 1 .5.5v10a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V9a.5.5 0 0 1 .5-.5Z"/><circle cx="12" cy="13.5" r="3.5"/>',
    chat: '<path d="M4.5 5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5.5 4V6a1 1 0 0 1 1-1Z"/><path d="M8.5 10.5h7"/>'
  };
  function plant(n, pot) { return window.GH_PLANT_SVG ? window.GH_PLANT_SVG(n, pot) : ''; }
  var STEPS = [
    { t: 'Willkommen im Gartenhelfer', d: 'Ich helfe Ihnen, Ihre Pflanzen gesund zu halten. Die Einführung dauert eine Minute.',
      art: function () { return '<div class="tu-trio">' + plant('Lavendel') + plant('Sonnenblume') + plant('Tomate') + '</div>'; } },
    { t: 'Foto machen', d: 'Fotografieren Sie eine Pflanze. Ich sage Ihnen, was es ist, ob ihr etwas fehlt und was zu tun ist.', nav: 'home',
      art: function () { return '<div class="tu-ic"><svg class="ghi-svg" viewBox="0 0 24 24">' + IC.camera + '</svg></div>'; } },
    { t: 'Diese Woche', d: 'Auf der Startseite steht, was diese Woche zu tun ist. Erledigtes haken Sie einfach ab.', nav: 'home',
      art: function () { return '<div class="tu-list"><div><i class="ok"></i><span>Tomaten gießen</span></div><div><i></i><span>Rosen düngen</span></div><div><i></i><span>Basilikum ernten</span></div></div>'; } },
    { t: 'Ihr Garten', d: 'Unter „Garten“ finden Sie alle Pflanzen. Wer mag, legt Garten und Wohnung als Plan an und stellt die Pflanzen hinein.', nav: 'garten-s',
      art: function () { return '<div class="tu-scene"><div class="tu-bed">' + plant('Tomate') + plant('Basilikum') + plant('Salat') + '</div></div>'; } },
    { t: 'Fragen Sie einfach', d: 'Im Chat beantworte ich jede Gartenfrage. Sagen Sie mir zum Beispiel „Ich habe eine Monstera im Wohnzimmer“, dann trage ich sie ein.', nav: 'ask-s',
      art: function () { return '<div class="tu-chat"><p class="me">Warum hat meine Monstera gelbe Blätter?</p><p>Meist ist sie zu nass. Lassen Sie die Erde oben antrocknen, bevor Sie gießen.</p></div>'; } },
    { t: 'Einfach oder Profi?', d: 'Wählen Sie, wie viel die App zeigen soll. Sie können das jederzeit in den Einstellungen ändern.', pick: true }
  ];
  var open = false;
  function tutorial() {
    if (open) return; open = true;
    var i = 0, ov = el('div', null, 'tu-ov'), card = el('div', null, 'tu-card');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Einführung');
    ov.append(card); document.body.append(ov); document.body.classList.add('tu-on');
    function finish(add) {
      try { localStorage.setItem('gh_tut', '1'); } catch (e) {}
      ov.remove(); document.body.classList.remove('tu-on'); mark(null); open = false;
      if (add && window.GH_ADD_PLANT) window.GH_ADD_PLANT();
    }
    function mark(s) { Array.prototype.forEach.call(document.querySelectorAll('#nav button'), function (b) { b.classList.toggle('tu-hl', !!s && b.dataset.s === s); }); }
    function paint() {
      var st = STEPS[i], last = i === STEPS.length - 1; card.textContent = '';
      var art = el('div', null, 'tu-art'); if (st.pick) { art.className = 'tu-pick'; art.append(modePicker(function () {})); } else art.innerHTML = st.art();
      var dots = el('div', null, 'tu-dots'); STEPS.forEach(function (_, j) { dots.append(el('i', null, j === i ? 'on' : '')); });
      var h = el('h2', st.t), p = el('p', st.d), row = el('div', null, 'tu-row');
      var skip = el('button', last ? 'Später' : 'Überspringen', 'alt'), next = el('button', last ? 'Erste Pflanze hinzufügen' : 'Weiter');
      skip.type = next.type = 'button';
      skip.onclick = function () { finish(false); };
      next.onclick = function () { if (last) finish(true); else { i++; paint(); } };
      if (i > 0) { var bk = el('button', 'Zurück', 'tu-back'); bk.type = 'button'; bk.onclick = function () { i--; paint(); }; card.append(bk); }
      card.append(art, dots, h, p, row); row.append(next, skip);
      mark(st.nav); next.focus();
    }
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') finish(false); });
    paint();
  }
  window.GH_TUTORIAL = tutorial;
  // Beim ersten Start: nach Anmeldung bzw. Einrichtung, sobald die Startseite sichtbar ist
  var tries = 0, iv = setInterval(function () {
    if (localStorage.getItem('gh_tut') || ++tries > 600) { clearInterval(iv); return; }
    var h = $('home'), ob = $('ghAuth');
    if (!ob && h && !h.classList.contains('hide') && h.offsetParent !== null && !document.querySelector('.gpl-ov') && !ob) { clearInterval(iv); tutorial(); }
  }, 700);
})();
