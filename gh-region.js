// Ortseingabe mit Vorschlägen (wie bei Karten-Apps). Ersetzt die Auswahlliste für die Region.
(function () {
  var css = document.createElement('style');
  css.textContent = '.regw{position:relative}.regi{margin:0!important}.regx{position:absolute;right:6px;top:6px;width:44px;height:44px;margin:0;padding:0;border:0;background:none;color:var(--mut);font-size:22px}' +
    '.regl{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:60;background:var(--card);border:2px solid var(--bd);border-radius:16px;box-shadow:0 8px 22px rgba(0,0,0,.2);overflow:hidden}' +
    '.regl button{display:block;width:100%;margin:0;border:0;border-bottom:1px solid var(--bd);border-radius:0;background:var(--card);color:var(--tx);text-align:left;padding:12px 16px;font-weight:700}' +
    '.regl button:last-child{border-bottom:0}.regl button small{display:block;font-weight:400;color:var(--mut);font-size:16px}.regl button.on{background:var(--gr);color:var(--grtx)}.regl button.on small{color:var(--grtx)}.regl p{margin:0;padding:12px 16px}';
  document.head.append(css);
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }

  window.regSel = function (val, fn) {
    var w = el('div', null, 'regw'), inp = el('input', null, 'regi'), clr = el('button', '✕', 'regx'), list = el('div', null, 'regl'), hint = el('p', 'Tippen Sie die ersten Buchstaben ein und wählen Sie einen Vorschlag. Ortssuche: © OpenStreetMap-Mitwirkende', 'note');
    var tm = 0, ctl = null, seq = 0, items = [], act = -1, picked = val || '';
    inp.type = 'text'; inp.value = val || ''; inp.placeholder = 'Ort oder Region, z. B. Dornbirn'; inp.autocomplete = 'off';
    inp.setAttribute('autocapitalize', 'words'); inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-expanded', 'false');
    clr.setAttribute('aria-label', 'Eingabe löschen'); clr.type = 'button';
    list.style.display = 'none'; list.setAttribute('role', 'listbox');
    clr.style.display = inp.value ? '' : 'none';

    function hide() { list.style.display = 'none'; inp.setAttribute('aria-expanded', 'false'); act = -1; }
    function pick(label) { picked = label; inp.value = label; clr.style.display = label ? '' : 'none'; fn(label); hide(); }
    function mark() { Array.prototype.forEach.call(list.querySelectorAll('button'), function (b, i) { b.className = i === act ? 'on' : ''; }); }
    function draw(its, q) {
      items = its; act = -1; list.textContent = '';
      its.forEach(function (it) {
        var b = el('button', null); b.type = 'button'; b.setAttribute('role', 'option'); b.setAttribute('translate', 'no');
        b.append(it.main); if (it.sub) b.append(el('small', it.sub));
        b.onpointerdown = function (e) { e.preventDefault(); pick(it.label); };
        list.append(b);
      });
      if (!its.length) {
        list.append(el('p', 'Keine Vorschläge gefunden. Sie können Ihre Eingabe auch so übernehmen.', 'note'));
        var u = el('button', 'Übernehmen: ' + q); u.type = 'button'; u.setAttribute('translate', 'no'); u.onpointerdown = function (e) { e.preventDefault(); pick(q); }; list.append(u);
      }
      list.style.display = ''; inp.setAttribute('aria-expanded', 'true');
    }
    function search(q) {
      if (ctl) ctl.abort();
      ctl = window.AbortController ? new AbortController() : null;
      var my = ++seq;
      fetch('/api/places?q=' + encodeURIComponent(q) + '&lang=' + encodeURIComponent(localStorage.getItem('gl') || 'de'), ctl ? { signal: ctl.signal } : {})
        .then(function (r) { return r.json(); })
        .then(function (d) { if (my === seq && document.activeElement === inp) draw((d && d.items) || [], q); })
        .catch(function (e) { if (e && e.name === 'AbortError') return; if (my === seq) draw([], q); });
    }
    inp.oninput = function () {
      clr.style.display = inp.value ? '' : 'none';
      clearTimeout(tm); var q = inp.value.trim();
      if (q.length < 2) { seq++; hide(); return; }
      tm = setTimeout(function () { search(q); }, 250);
    };
    inp.onkeydown = function (e) {
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); act = Math.min(act + 1, items.length - 1); mark(); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); act = Math.max(act - 1, 0); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (list.style.display !== 'none' && act > -1 && items[act]) pick(items[act].label); else { hide(); if (inp.value.trim() !== picked) pick(inp.value.trim()); } }
      else if (e.key === 'Escape') hide();
    };
    inp.onchange = function () { var v = inp.value.trim(); if (v !== picked) { picked = v; fn(v); } };
    inp.onblur = function () { setTimeout(hide, 150); };
    clr.onclick = function () { inp.value = ''; clr.style.display = 'none'; picked = ''; fn(''); hide(); inp.focus(); };
    w.append(inp, clr, list);
    var outer = el('div'); outer.append(w, hint);
    return outer;
  };
  try { if (document.getElementById('g_reg') && typeof draw === 'function') draw(); } catch (e) {} // GH_REDRAW
})();
