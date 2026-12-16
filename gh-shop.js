// Einkaufszettel: sieht aus wie ein Zettel mit Linien, Dinge werden "aufgeschrieben" und mit dem Stift durchgestrichen.
// Bleibt anbindbar an den Chat (window.GH_SHOP.add) und an den Foto-Check.
(function () {
  var main = document.querySelector('main');
  if (!main || !window.S) return;
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  function list() { if (!Array.isArray(window.shop)) window.shop = []; return window.shop; }
  function save() { try { if (window.saveX) window.saveX(); } catch (e) {} }
  function cap(s) { s = String(s).trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function key(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
      .filter(function (w) { return w && w !== 'der' && w !== 'die' && w !== 'das' && w !== 'ein' && w !== 'eine'; })
      .map(function (w) { return w.length > 3 ? w.replace(/(en|n|e|s)$/, function (m, g, off) { return off >= 3 ? '' : m; }) : w; }).join(' ');
  }

  var HAND = "'Segoe Print','Bradley Hand','Chalkboard SE','Marker Felt','Noteworthy','Comic Neue','Comic Sans MS',cursive";
  var LINE = 42; // Höhe einer Zeile auf dem Zettel
  var css = el('style');
  css.textContent = '#shop{display:none}' +
    '.zwrap{position:relative;margin:10px 2px 18px;padding-top:6px}' +
    '.ztape{position:absolute;top:-4px;left:50%;width:96px;height:28px;margin-left:-48px;background:rgba(255,214,102,.75);transform:rotate(-2.5deg);z-index:2;box-shadow:0 1px 3px rgba(0,0,0,.15);border-left:2px dotted rgba(255,255,255,.6);border-right:2px dotted rgba(255,255,255,.6)}' +
    '.zpaper{position:relative;background:#fffdf2;color:#2b2b2b;border-radius:6px 6px 14px 14px;box-shadow:0 10px 24px rgba(60,50,20,.22),0 1px 0 rgba(0,0,0,.06);transform:rotate(-.5deg);padding:26px 0 8px;font-family:' + HAND + ';overflow:hidden}' +
    '.zpaper::before{content:"";position:absolute;top:0;bottom:0;left:46px;width:2px;background:rgba(224,110,110,.55)}' +
    '.zhead{padding:2px 16px 8px 62px;border-bottom:2px solid rgba(224,110,110,.5)}' +
    '.zhead h1{margin:0;font-size:32px;line-height:1.1;font-weight:700;color:#1f3a5f;padding:0;font-family:inherit;letter-spacing:.2px}' +
    '.zhead small{display:block;font-size:17px;color:#6b7a8c;font-family:inherit;margin-top:2px}' +
    '.zrow,.zblank,.zadd{min-height:' + LINE + 'px;border-bottom:1px solid #cfe0ef;display:flex;align-items:center;gap:10px;padding:0 10px 0 14px}' +
    '.zrow{cursor:pointer;position:relative;-webkit-user-select:none;user-select:none}.zrow:active{background:rgba(31,58,95,.05)}' +
    '.zbox{flex:none;width:26px;height:26px;border:2.5px solid #3a4a5f;border-radius:5px 7px 5px 8px;position:relative;margin-left:2px;background:#fffdf2}' +
    '.zrow.done .zbox::after{content:"✓";position:absolute;left:1px;top:-9px;font-size:30px;line-height:1;color:#1f6fd1;font-weight:700;animation:zpop .25s ease-out}' +
    '.ztxt{flex:1;min-width:0;font-size:24px;line-height:1.15;color:#1f3a5f;padding:5px 0;overflow-wrap:anywhere;position:relative}' +
    '.ztxt span{position:relative;display:inline}' +
    '.zrow.done .ztxt span{color:#8a97a6;background:linear-gradient(#d23c3c,#d23c3c) 0 55%/100% 3px no-repeat;animation:zstrike .3s ease-out}' +
    '.zrow.new .ztxt span{animation:zink .55s steps(14,end) both}' +
    '.zsrc{display:block;font-size:14px;color:#8a97a6;line-height:1.1;margin-top:-2px}' +
    '.zdel{flex:none;background:none;box-shadow:none;border:0;color:#a9b4c0;font:inherit;font-size:20px;padding:6px 8px;margin:0;width:auto;border-radius:10px;line-height:1}' +
    '.zdel.ask{color:#d23c3c;font-size:16px;font-weight:700}' +
    '.zadd .zbox{border-style:dashed;border-color:#b6c3d1}.zadd input[type=text],.zadd input[type=text]:focus{flex:1;min-width:0;font-family:inherit;font-size:24px;color:#1f3a5f;background:transparent;border:0;box-shadow:none;outline:0;padding:6px 0;margin:0;border-radius:0;width:auto}' +
    '.zadd input::placeholder{color:#a9b4c0}' +
    '.zadd button{flex:none;width:44px;height:44px;border-radius:50%;padding:0;margin:0;font-size:22px;background:#1f3a5f;color:#fff;box-shadow:0 2px 0 rgba(0,0,0,.2)}' +
    '.zfoot{padding:8px 16px 4px 62px;font-size:19px;color:#6b7a8c;display:flex;align-items:center;justify-content:space-between;gap:10px}' +
    '.zbar{height:8px;background:#e7eef5;border-radius:6px;overflow:hidden;margin:0 16px 4px 62px}.zbar i{display:block;height:100%;background:#4a9e5c;border-radius:6px;transition:width .3s}' +
    '.zsec{margin:16px 4px 8px;font-weight:800;color:var(--mut);font-size:15px;letter-spacing:.3px;text-transform:uppercase}' +
    '.znotes{display:flex;flex-wrap:wrap;gap:10px;margin:0 2px 8px}' +
    '.znote{width:auto;margin:0;padding:10px 14px;font-family:' + HAND + ';font-size:19px;font-weight:700;color:#4a3d12;background:#ffe27a;border-radius:3px;box-shadow:0 3px 6px rgba(0,0,0,.18);transform:rotate(-1.5deg)}' +
    '.znote:nth-child(2n){transform:rotate(1.4deg);background:#ffd1dc;color:#5a2a38}.znote:nth-child(3n){transform:rotate(-.6deg);background:#c9ecff;color:#1d4456}' +
    '.zacts{display:flex;flex-wrap:wrap;gap:8px;margin:12px 2px 0}.zacts button{width:auto;margin:0;flex:1;min-width:140px}' +
    '@keyframes zink{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}' +
    '@keyframes zstrike{from{background-size:0 3px}to{background-size:100% 3px}}' +
    '@keyframes zpop{from{transform:scale(.3) rotate(-20deg);opacity:0}to{transform:none;opacity:1}}' +
    '@media (prefers-reduced-motion:reduce){.zrow *{animation:none!important}}';
  document.head.append(css);

  var sec = el('section'); sec.id = 'shop-s'; sec.className = 'hide'; main.append(sec); window.S.push('shop-s');
  var fresh = null; // Eintrag, der gerade aufgeschrieben wurde (für die Schreib-Animation)

  // Hinzufügen mit Prüfung auf Duplikate. Gibt für den Chat ein Ergebnis mit Rückgängig zurück.
  function add(text, src) {
    text = String(text || '').trim().slice(0, 60);
    if (!text) return { dup: false, added: false };
    var L = list(), k = key(text);
    for (var i = 0; i < L.length; i++) {
      if (key(L[i].t) === k) {
        if (!L[i].done) return { dup: true, added: false };
        var x = L[i]; x.done = false; fresh = x; save();
        return { added: true, undo: function () { x.done = true; save(); } };
      }
    }
    var it = { t: cap(text), done: false }; if (src) it.src = src;
    L.push(it); fresh = it; save();
    return { added: true, undo: function () { var j = list().indexOf(it); if (j > -1) list().splice(j, 1); save(); } };
  }
  window.GH_SHOP = { add: add, open: function () { window.show('shop-s'); } };

  function toggle(x) { x.done = !x.done; fresh = null; save(); paint(); tile(); }
  function row(x) {
    var r = el('div', null, 'zrow' + (x.done ? ' done' : '') + (x === fresh ? ' new' : '')), bx = el('span', null, 'zbox'), t = el('div', null, 'ztxt'), s = el('span', x.t), d = el('button', '✕', 'zdel');
    r.setAttribute('role', 'checkbox'); r.setAttribute('aria-checked', x.done ? 'true' : 'false'); r.tabIndex = 0;
    s.setAttribute('translate', 'no'); t.append(s);
    var from = x.src === 'chat' ? '💬 aus dem Chat' : x.src === 'foto' ? '📷 aus dem Foto-Check' : '';
    if (from) t.append(el('small', from, 'zsrc'));
    d.type = 'button'; d.setAttribute('aria-label', 'Von der Liste entfernen');
    r.onclick = function () { toggle(x); };
    r.onkeydown = function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(x); } };
    d.onclick = function (e) {
      e.stopPropagation();
      if (d.dataset.s !== '1') { d.dataset.s = '1'; d.textContent = 'weg?'; d.className = 'zdel ask'; setTimeout(function () { d.dataset.s = ''; d.textContent = '✕'; d.className = 'zdel'; }, 3000); return; }
      var L = list(); L.splice(L.indexOf(x), 1); save(); paint(); tile();
    };
    r.append(bx, t, d);
    return r;
  }
  function share() {
    var L = list(), t = '🛒 Einkaufszettel\n' + L.filter(function (x) { return !x.done; }).map(function (x) { return '⬜ ' + x.t; }).join('\n') +
      (L.some(function (x) { return x.done; }) ? '\n' + L.filter(function (x) { return x.done; }).map(function (x) { return '✅ ' + x.t; }).join('\n') : '');
    if (navigator.share) { navigator.share({ text: t }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { if (window.toast) window.toast('Zettel kopiert ✔'); }, function () { window.prompt('Text zum Kopieren:', t); });
    else window.prompt('Text zum Kopieren:', t);
  }
  function paint(focus) {
    var L = list(), open = L.filter(function (x) { return !x.done; }), done = L.length - open.length;
    sec.textContent = '';
    var wrap = el('div', null, 'zwrap'), paper = el('div', null, 'zpaper'), head = el('div', null, 'zhead');
    head.append(el('h1', 'Einkaufszettel'), el('small', new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })));
    paper.append(head);
    L.forEach(function (x) { paper.append(row(x)); });

    // Letzte Zeile: hier wird aufgeschrieben
    var ad = el('div', null, 'zadd'), inp = el('input'), pen = el('button', '✏️');
    inp.type = 'text'; inp.placeholder = L.length ? 'Noch etwas aufschreiben …' : 'Was brauchen Sie? …'; inp.maxLength = 60;
    inp.setAttribute('enterkeyhint', 'done'); inp.setAttribute('aria-label', 'Neuen Eintrag aufschreiben'); inp.autocomplete = 'off';
    pen.type = 'button'; pen.setAttribute('aria-label', 'Aufschreiben');
    function go() {
      var v = inp.value, r = add(v, '');
      if (r.dup && window.toast) window.toast('Steht schon auf dem Zettel');
      if (r.added || r.dup) { paint(true); tile(); }
    }
    pen.onclick = go; inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    ad.append(el('span', null, 'zbox'), inp, pen);
    paper.append(ad);
    for (var i = L.length; i < 5; i++) paper.append(el('div', null, 'zblank')); // leere Zeilen, damit es wie ein Zettel aussieht

    if (L.length) {
      var bar = el('div', null, 'zbar'), bi = el('i'); bi.style.width = Math.round(100 * done / L.length) + '%'; bar.append(bi);
      paper.append(el('div', open.length ? open.length + (open.length === 1 ? ' Sache fehlt noch' : ' Sachen fehlen noch') : '🎉 Alles besorgt!', 'zfoot'), bar);
    }
    wrap.append(el('div', null, 'ztape'), paper);
    sec.append(wrap);

    var notes = el('div', null, 'znotes');
    ['Blumenerde', 'Dünger', 'Saatgut', 'Schneckenkorn', 'Handschuhe', 'Mulch'].forEach(function (n) {
      var b = el('button', n, 'znote'); b.type = 'button';
      b.onclick = function () { var r = add(n, ''); if (r.dup && window.toast) window.toast('Steht schon auf dem Zettel'); paint(); tile(); }; notes.append(b);
    });
    sec.append(el('div', 'Zum Aufschreiben antippen', 'zsec'), notes);

    if (L.length) {
      var acts = el('div', null, 'zacts'), sh = el('button', '📤 Zettel teilen', 'alt');
      sh.onclick = share; acts.append(sh);
      if (done) {
        var cl = el('button', '🧹 Erledigtes abreißen', 'alt');
        cl.onclick = function () {
          if (cl.dataset.s !== '1') { cl.dataset.s = '1'; cl.textContent = 'Wirklich entfernen?'; setTimeout(function () { cl.dataset.s = ''; cl.textContent = '🧹 Erledigtes abreißen'; }, 3500); return; }
          window.shop = list().filter(function (x) { return !x.done; }); save(); paint(); tile();
        };
        acts.append(cl);
      }
      sec.append(acts);
    }
    fresh = null;
    if (focus) { try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } }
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
