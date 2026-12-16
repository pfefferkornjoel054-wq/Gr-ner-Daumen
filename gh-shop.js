// Einkaufsliste als eigene Ansicht: abhakbar, mit Schnellauswahl, teilen und Anbindung an den Chat.
(function () {
  var main = document.querySelector('main');
  if (!main || !window.S) return;
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  function list() { if (!Array.isArray(window.shop)) window.shop = []; return window.shop; }
  function save() { try { if (window.saveX) window.saveX(); } catch (e) {} }
  function cap(s) { s = String(s).trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function key(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
      .filter(function (w) { return w && w !== 'der' && w !== 'die' && w !== 'das' && w !== 'ein' && w !== 'eine'; })
      .map(function (w) { return w.length > 3 ? w.replace(/(en|n|e|s)$/, function (m, g, off) { return off >= 3 ? '' : m; }) : w; }).join(' ');
  }

  var css = el('style');
  css.textContent = '#shop{display:none}' +
    '.shero{background:linear-gradient(135deg,#f08c00,#ffb347 70%,#f6c744);color:#fff;border-radius:28px;padding:18px 20px 16px;margin:0 0 14px;box-shadow:0 8px 22px rgba(240,140,0,.3)}' +
    '.shero h1{margin:0;font-size:30px;color:#fff;padding:0}.shero p{margin:2px 0 10px;font-size:19px}.shero .bar{background:rgba(255,255,255,.35);margin:0}.shero .bar i{background:#fff}' +
    '.sadd{display:flex;gap:8px;margin:0 0 10px}.sadd input{margin:0;flex:1;min-width:0}.sadd button{width:60px;margin:0;padding:0;font-size:32px;flex:none}' +
    '.schips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px}.schips button{width:auto;margin:0;padding:10px 14px;font-size:17px}' +
    '.sh2{font-size:19px;color:var(--mut);margin:16px 2px 8px;font-weight:800}' +
    '.srow{display:flex;align-items:center;gap:12px;background:var(--card);border:2px solid var(--bd);border-radius:20px;padding:10px 12px;margin:0 0 8px;box-shadow:0 2px 8px rgba(0,0,0,.05);cursor:pointer}' +
    '.scheck{width:42px;height:42px;border-radius:50%;padding:0;margin:0;flex:none;border:3px solid var(--gr);background:transparent;color:var(--grtx);font-size:24px;line-height:1}.srow.done .scheck{background:var(--gr)}' +
    '.srow.done .stxt b{text-decoration:line-through;opacity:.6}.stxt{flex:1;min-width:0}.stxt b{display:block;overflow-wrap:anywhere}.stxt small{color:var(--mut);font-size:15px}' +
    '.sdel{width:auto;margin:0;padding:8px 12px;font-size:17px;flex:none;background:none;color:var(--mut)}' +
    '.sempty{text-align:center;padding:20px 8px;color:var(--mut)}.sempty .em{font-size:60px;line-height:1.2}.sfoot{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.sfoot button{width:auto;margin:0;padding:12px 16px;font-size:18px}';
  document.head.append(css);

  var sec = el('section'); sec.id = 'shop-s'; sec.className = 'hide'; main.append(sec); window.S.push('shop-s');

  // Hinzufügen mit Prüfung auf Duplikate. Gibt für den Chat ein Ergebnis mit Rückgängig zurück.
  function add(text, src) {
    text = String(text || '').trim().slice(0, 60);
    if (!text) return { dup: false, added: false };
    var L = list(), k = key(text);
    for (var i = 0; i < L.length; i++) {
      if (key(L[i].t) === k) {
        if (!L[i].done) return { dup: true, added: false };
        var x = L[i]; x.done = false; save();
        return { added: true, undo: function () { x.done = true; save(); } };
      }
    }
    var it = { t: cap(text), done: false }; if (src) it.src = src;
    L.push(it); save();
    return { added: true, undo: function () { var j = list().indexOf(it); if (j > -1) list().splice(j, 1); save(); } };
  }
  window.GH_SHOP = { add: add, open: function () { window.show('shop-s'); } };

  function toggle(x) { x.done = !x.done; save(); paint(); tile(); }
  function row(x) {
    var r = el('div', null, 'srow' + (x.done ? ' done' : '')), c = el('button', x.done ? '✓' : '', 'scheck'), t = el('div', null, 'stxt'), b = el('b', x.t), d = el('button', '✕', 'sdel');
    c.type = 'button'; c.setAttribute('aria-label', x.done ? 'Wieder auf die Liste setzen' : 'Als erledigt abhaken');
    b.setAttribute('translate', 'no'); t.append(b);
    var from = x.src === 'chat' ? '💬 Aus dem Chat' : x.src === 'foto' ? '📷 Aus dem Foto-Check' : '';
    if (from) t.append(el('small', from));
    r.onclick = function () { toggle(x); };
    d.onclick = function (e) {
      e.stopPropagation();
      if (d.dataset.s !== '1') { d.dataset.s = '1'; d.textContent = 'Löschen?'; d.style.color = '#c92a2a'; setTimeout(function () { d.dataset.s = ''; d.textContent = '✕'; d.style.color = ''; }, 3500); return; }
      var L = list(); L.splice(L.indexOf(x), 1); save(); paint(); tile();
    };
    r.append(c, t, d);
    return r;
  }
  function share() {
    var L = list(), t = '🛒 Einkaufsliste\n' + L.filter(function (x) { return !x.done; }).map(function (x) { return '⬜ ' + x.t; }).join('\n') +
      (L.some(function (x) { return x.done; }) ? '\n' + L.filter(function (x) { return x.done; }).map(function (x) { return '✅ ' + x.t; }).join('\n') : '');
    if (navigator.share) { navigator.share({ text: t }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { if (window.toast) window.toast('Liste kopiert ✔'); }, function () { window.prompt('Text zum Kopieren:', t); });
    else window.prompt('Text zum Kopieren:', t);
  }
  function paint() {
    var L = list(), open = L.filter(function (x) { return !x.done; }), done = L.filter(function (x) { return x.done; });
    sec.textContent = '';
    var back = el('button', '← Zurück', 'back'); back.onclick = function () { window.show('home'); };
    var hero = el('div', null, 'shero'), bar = el('div', null, 'bar'), bi = el('i');
    bi.style.width = (L.length ? Math.round(100 * done.length / L.length) : 0) + '%'; bar.append(bi);
    hero.append(el('h1', '🛒 Einkaufsliste'), el('p', L.length ? done.length + ' von ' + L.length + ' erledigt' : 'Noch nichts auf der Liste'), bar);
    var addrow = el('div', null, 'sadd'), inp = el('input'), plus = el('button', '＋');
    inp.type = 'text'; inp.placeholder = 'Was brauchen Sie? z. B. Blumenerde'; inp.maxLength = 60; inp.setAttribute('enterkeyhint', 'done');
    plus.type = 'button'; plus.setAttribute('aria-label', 'Hinzufügen');
    function go() { var r = add(inp.value, ''); if (r.dup && window.toast) window.toast('Steht schon auf der Liste'); if (r.added || r.dup) { paint(); tile(); } }
    plus.onclick = go; inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    addrow.append(inp, plus);
    sec.append(back, hero, addrow);
    var chips = el('div', null, 'schips');
    ['Blumenerde', 'Dünger', 'Saatgut', 'Schneckenkorn', 'Gartenhandschuhe', 'Mulch'].forEach(function (n) {
      var b = el('button', n, 'alt'); b.type = 'button';
      b.onclick = function () { add(b.textContent, ''); paint(); tile(); }; chips.append(b);
    });
    if (!L.length) {
      var em = el('div', null, 'sempty'); em.append(el('div', '🧺', 'em'), el('p', 'Ihre Liste ist leer. Tippen Sie oben etwas ein, nehmen Sie einen Vorschlag oder bitten Sie im Chat darum.'));
      sec.append(el('div', 'Schnell hinzufügen', 'sh2'), chips, em);
      return;
    }
    if (open.length) { sec.append(el('div', 'Noch zu kaufen (' + open.length + ')', 'sh2')); open.forEach(function (x) { sec.append(row(x)); }); }
    else sec.append(el('p', '🎉 Alles gekauft!', 'sub'));
    if (done.length) { sec.append(el('div', 'Erledigt (' + done.length + ')', 'sh2')); done.forEach(function (x) { sec.append(row(x)); }); }
    sec.append(el('div', 'Schnell hinzufügen', 'sh2'), chips);
    var foot = el('div', null, 'sfoot'), sh = el('button', '📤 Liste teilen', 'alt');
    sh.onclick = share; foot.append(sh);
    if (done.length) {
      var cl = el('button', '🧹 Erledigte entfernen', 'alt');
      cl.onclick = function () {
        if (cl.dataset.s !== '1') { cl.dataset.s = '1'; cl.textContent = 'Wirklich entfernen?'; cl.style.borderColor = '#c92a2a'; setTimeout(function () { cl.dataset.s = ''; cl.textContent = '🧹 Erledigte entfernen'; cl.style.borderColor = ''; }, 3500); return; }
        window.shop = list().filter(function (x) { return !x.done; }); save(); paint(); tile();
      };
      foot.append(cl);
    }
    sec.append(foot);
  }
  function tile() {
    var t = $('bGarten2'), s = t && t.querySelector('small'); if (!s) return;
    var n = list().filter(function (x) { return !x.done; }).length;
    s.textContent = n ? n + ' offen' : 'Was fehlt noch?';
  }
  var show0 = window.show;
  window.show = function (id) { show0.apply(this, arguments); if (id === 'shop-s') paint(); if (id === 'home') tile(); };
  var tl = $('bGarten2'); if (tl) tl.onclick = function () { window.show('shop-s'); };
  tile();
})();
