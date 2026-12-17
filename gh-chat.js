// Chat-Ansicht für "Fragen": Verlauf, kurze Antworten, verbessertes Mikrofon.
(function () {
  var sec = document.getElementById('ask-s');
  if (!sec || !window.claude) return;
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  var ST = { chats: [] }, cur = null, view = 'chat', busy = false, rec = null, listening = false;
  try { ST = JSON.parse(localStorage.getItem('gchat') || '') || ST; } catch (e) {}
  if (!Array.isArray(ST.chats)) ST.chats = [];
  function save() { ST.chats = ST.chats.slice(0, 20); try { localStorage.setItem('gchat', JSON.stringify(ST)); } catch (e) {} }

  var css = el('style');
  css.textContent = '#ask-s:not(.hide){display:flex;flex-direction:column;min-height:calc(100dvh - 190px)}#cbox{flex:1}' +
    '.cb{max-width:88%;padding:12px 16px;border-radius:20px;margin:0 0 10px;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.cb.u{margin-left:auto;background:var(--gr);color:var(--grtx);border-bottom-right-radius:6px}' +
    '.cb.a{background:var(--card);border:2px solid var(--bd);border-bottom-left-radius:6px}' +
    '.cact{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}.cact button,.cbar button{width:auto;margin:0;padding:10px 14px;font-size:17px}' +
    '.cb.n{max-width:100%;white-space:normal;background:var(--card);border:2px solid var(--gr)}.cb.n .cact{margin:10px 0 0}.cbar{display:flex;gap:8px;margin:0 0 12px}#cstat{min-height:22px;margin:4px 4px 6px}' +
    '#ccomp{position:sticky;bottom:calc(92px + env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:8px;background:var(--card);border:2px solid var(--bd);border-radius:30px;padding:8px;box-shadow:0 4px 14px rgba(0,0,0,.14)}' +
    '#ccomp textarea{flex:1;min-width:0;font:inherit;border:0;outline:0;background:transparent;color:var(--tx);resize:none;padding:10px 8px;max-height:140px;margin:0}' +
    '#ccomp button{width:52px;height:52px;padding:0;margin:0;border-radius:50%;font-size:24px;flex:none}' +
    '#cMic.on{background:#c92a2a;color:#fff;border-color:#c92a2a;animation:cpulse 1.2s infinite}@keyframes cpulse{50%{box-shadow:0 0 0 12px rgba(201,42,42,.25)}}' +
    '.dots i{display:inline-block;width:10px;height:10px;margin:0 3px;border-radius:50%;background:var(--mut);animation:cdot 1s infinite}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}@keyframes cdot{50%{opacity:.25}}';
  document.head.append(css);

  // ---------- Aufbau ----------
  sec.textContent = '';
  var back = el('button', '← Zurück', 'back'), bNew = el('button', '➕ Neuer Chat', 'alt'), bHist = el('button', '🕘 Verlauf', 'alt'), bar = el('div', null, 'cbar');
  bar.append(bNew, bHist);
  var box = el('div'); box.id = 'cbox';
  var stat = el('div', null, 'note'); stat.id = 'cstat'; stat.setAttribute('aria-live', 'polite');
  var comp = el('div'); comp.id = 'ccomp';
  var q = el('textarea'); q.id = 'cq'; q.rows = 1; q.placeholder = 'Frage eingeben …'; q.setAttribute('enterkeyhint', 'send');
  var mic = el('button', '🎤', 'alt'); mic.id = 'cMic'; mic.setAttribute('aria-label', 'Sprechen');
  var snd = el('button', '➤'); snd.id = 'cSend'; snd.setAttribute('aria-label', 'Senden');
  comp.append(q, mic, snd);
  sec.append(back, el('h2', 'Fragen an den Gartenhelfer'), bar, box, stat, comp);
  back.onclick = function () { if (listening) stopMic(true); show('home'); };

  function fit() { q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight || 0, 140) + 'px'; }
  function down() { setTimeout(function () { if (!sec.classList.contains('hide')) window.scrollTo(0, document.documentElement.scrollHeight); }, 30); }
  function clean(t) { return String(t || '').replace(/\*\*|__/g, '').replace(/^#+\s*/gm, '').replace(/^\s*[-*•]\s+/gm, '• ').trim(); }
  function bub(r, t, ui) { var d = el('div', null, 'cb ' + r); if (!ui) d.setAttribute('translate', 'no'); d.textContent = t; return d; }
  function gstate() {
    var bs = (window.beds || []).slice(0, 20), ps = (window.gp || []).slice(0, 30).map(function (p) { return p.name + (p.bed ? ' (Beet: ' + p.bed + ')' : ' (ohne Beet)'); }), ts = [];
    (window.GH_TK || []).forEach(function (t) { if (!t.done) ts.push(t.t); });
    (window.gp || []).forEach(function (p) { (p.todos || []).concat(p.cal2 || []).forEach(function (t) { if (!t.done) ts.push(p.name + ': ' + t.t); }); });
    var sh = (window.shop || []).filter(function (x) { return !x.done; }).map(function (x) { return x.t; }).slice(0, 20);
    return 'Aktueller Garten der Person. Einkaufsliste (offen): ' + (sh.join(', ') || 'leer') + '. Beete: ' + (bs.join(', ') || 'keine') + '. Namen mit 🏠 am Anfang sind Räume der Wohnung, Pflanzen dort sind Zimmerpflanzen. Pflanzen: ' + (ps.join(', ') || 'keine') + '. Offene Aufgaben: ' + (ts.slice(0, 25).map(function (x) { return x.slice(0, 70); }).join('; ') || 'keine') + '. ';
  }
  function sys() {
    var lg = { en: 'Englisch', fr: 'Französisch', it: 'Italienisch', tr: 'Türkisch' }[localStorage.getItem('gl')] || 'Deutsch';
    return (window.GB || 'Du bist ein freundlicher Gartenberater. ') + 'Heute ist der ' + new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' (' + iso(new Date()) + '). ' + gstate() +
      'Antworte auf ' + lg + ' in einfacher, warmer Sprache ohne Fachbegriffe. Halte dich kurz: meist 2 bis 4 Sätze. Nur wenn die Frage es braucht (Anleitung, mehrere Schritte, Sicherheit), werde ausführlicher, aber höchstens etwa 150 Wörter und mit kurzen nummerierten Schritten. Beginne direkt mit der Antwort. Kein Markdown, keine Sternchen, keine Überschriften. Wenn dir eine wichtige Angabe fehlt, frage am Ende in einem Satz danach. Rate bei Giftigkeit, Pilzen oder Gesundheit von Haustieren im Zweifel zur Rückfrage bei Fachleuten. ' +
      'Du hast das Werkzeug garten_eintragen. Rufe es auf, wenn die Person Pflanzen, Beete oder Vorhaben nennt, die oben noch fehlen (zum Beispiel trägt "die Karotten im Hochbeet" die Pflanze Karotten und das Beet Hochbeet ein), oder wenn deine Antwort eine konkrete Aufgabe mit passendem Zeitpunkt enthält (zum Beispiel "in 2 Wochen düngen"), höchstens 3 Aufgaben pro Antwort und keine allgemeinen Tipps. Was oben schon steht, auch in anderer Schreibweise oder in Einzahl oder Mehrzahl, trägst du nicht noch einmal ein. Nutze für Beete und Pflanzen die Namen von oben. Wenn die Person sagt, dass sie etwas braucht, kaufen will oder auf die Einkaufsliste setzen möchte, oder wenn deine Antwort eine Anschaffung empfiehlt, ohne die die Aufgabe nicht geht (zum Beispiel Schneckenkorn gegen Schnecken), trage es unter einkauf ein, höchstens 3 Dinge mit kurzem Namen. Bei reinen Wissensfragen rufst du das Werkzeug nicht auf. Schreibe nicht selbst, was eingetragen wurde, die App zeigt es an.';
  }

  // ---------- Anzeige ----------
  function render() {
    view = 'chat'; comp.style.display = ''; box.textContent = '';
    var m = cur ? cur.m : [];
    if (!m.length) {
      box.append(bub('a', 'Guten Tag! Fragen Sie mich alles rund um Ihren Garten. Sie können tippen oder auf das Mikrofon tippen und sprechen.', true));
      var ch = el('div', null, 'cact');
      ['Warum werden Tomatenblätter gelb?', 'Wann schneide ich Rosen?', 'Was hilft gegen Schnecken?', 'Was tun bei Frost?'].forEach(function (t) {
        var b = el('button', t, 'alt'); b.onclick = function () { send(b.textContent, false, true); }; ch.append(b);
      });
      box.append(ch);
    }
    m.forEach(function (x) {
      box.append(x.r === 'n' ? note(x) : bub(x.r, x.t, x.ui));
      if (x.r === 'a' && !x.ui && window.GH_REPORT) { var rp = el('button', 'Antwort melden', 'gh-report'); rp.type = 'button'; rp.onclick = function () { window.GH_REPORT(x.t); }; box.append(rp); }
    });
    var last = null; m.forEach(function (x) { if (x.r !== 'n') last = x; });
    if (last && last.r === 'a') {
      var act = el('div', null, 'cact'), sp = el('button', '🔊 Vorlesen', 'alt'), mo = el('button', '➕ Mehr Details', 'alt');
      sp.onclick = function () { if (window.speechSynthesis && speechSynthesis.speaking) speechSynthesis.cancel(); else if (window.speak) speak(last.t); };
      mo.onclick = function () { send('Bitte erkläre das etwas ausführlicher, mit konkreten Schritten.', false, true); };
      act.append(sp, mo);
      if (last.cut) { var w = el('button', '⏩ Weiter', 'alt'); w.onclick = function () { send('Bitte schreibe deine letzte Antwort zu Ende.', false, true); }; act.append(w); }
      box.append(act);
    }
    down();
  }
  function history() {
    view = 'hist'; comp.style.display = 'none'; stat.textContent = ''; box.textContent = '';
    box.append(el('h2', 'Frühere Chats'));
    if (!ST.chats.length) box.append(el('p', 'Noch keine Chats. Stellen Sie Ihre erste Frage.', 'sub'));
    ST.chats.forEach(function (c) {
      var card = el('div', null, 'card'), t = el('b', c.title), open = el('button', 'Öffnen', 'small'), del = el('button', 'Löschen', 'small alt');
      t.setAttribute('translate', 'no');
      card.append(t, el('div', new Date(c.t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) + ' · ' + c.m.filter(function (x) { return x.r === 'u'; }).length + ' Fragen', 'note'), open, del);
      open.onclick = function () { cur = c; render(); };
      del.onclick = function () {
        if (del.dataset.s !== '1') { del.dataset.s = '1'; del.textContent = 'Wirklich löschen?'; del.style.borderColor = '#c92a2a'; setTimeout(function () { del.dataset.s = ''; del.textContent = 'Löschen'; del.style.borderColor = ''; }, 4000); return; }
        ST.chats = ST.chats.filter(function (x) { return x !== c; }); if (cur === c) cur = null; save(); history();
      };
      box.append(card);
    });
  }

  // ---------- Eintragen in Garten und Kalender ----------
  var STOP = { der: 1, die: 1, das: 1, mein: 1, meine: 1, meinen: 1, im: 1, am: 1, ein: 1, eine: 1 };
  function iso(d) { d = new Date(d); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function key(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
      .filter(function (w) { return w && !STOP[w]; }).map(function (w) { return w.length > 3 ? w.replace(/(en|n|e|s)$/, function (m, g, off) { return off >= 3 ? '' : m; }) : w; }).join(' ');
  }
  function cap(s) { s = String(s).trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function findBy(list, name, get) { var k = key(name); if (!k) return null; for (var i = 0; i < list.length; i++) if (key(get(list[i])) === k) return list[i]; return null; }
  function words(t) { return key(t).split(' ').filter(function (w) { return w.length > 2; }); }
  function sameTask(a, b) {
    var A = words(a), B = words(b); if (!A.length || !B.length) return false;
    return A.filter(function (w) { return B.indexOf(w) > -1; }).length / Math.min(A.length, B.length) >= 0.7;
  }
  function allTasks(plant) {
    var L = []; (window.GH_TK || []).forEach(function (t) { L.push(t.t); });
    (window.gp || []).forEach(function (p) { if (plant && p !== plant) return; (p.todos || []).concat(p.cal2 || []).forEach(function (t) { L.push(t.t); }); });
    return L;
  }
  function hasActs(a) { return !!a && ((a.beete || []).length + (a.pflanzen || []).length + (a.aufgaben || []).length + (a.einkauf || []).length > 0); }
  function persist() { try { if (window.save2) window.save2(); if (window.saveX) window.saveX(); if (window.GH_TKSAVE) window.GH_TKSAVE(); if (window.render) window.render(); } catch (e) {} }
  function apply(a) {
    if (!hasActs(a) || !window.gp || !window.beds) return null;
    var lines = [], undo = [], dup = [], today = iso(new Date()), beds = window.beds, gp = window.gp;
    window.OPEN = window.OPEN || {};
    function bedFor(n) {
      if (!n) return '';
      var ex = findBy(beds, n, function (b) { return b; }); if (ex) return ex;
      var nb = cap(n); beds.push(nb);
      undo.push(function () { var i = beds.indexOf(nb); if (i > -1) beds.splice(i, 1); });
      lines.push('🟫 Beet „' + nb + '“ angelegt'); return nb;
    }
    var shopAdded = false;
    (a.einkauf || []).forEach(function (n) {
      var r = window.GH_SHOP ? window.GH_SHOP.add(n, 'chat') : null;
      if (!r) return;
      if (r.dup) { dup.push(cap(n)); return; }
      if (r.added) { shopAdded = true; undo.push(r.undo); lines.push('🛒 „' + cap(n) + '“ auf die Einkaufsliste'); }
    });
    (a.beete || []).forEach(function (n) { if (findBy(beds, n, function (b) { return b; })) dup.push(cap(n)); else bedFor(n); });
    (a.pflanzen || []).forEach(function (p) {
      var ex = findBy(gp, p.name, function (x) { return x.name; });
      if (ex) {
        if (!ex.bed && p.beet) { var b0 = bedFor(p.beet); ex.bed = b0; window.OPEN['b:' + b0] = true; undo.push(function () { ex.bed = ''; }); lines.push('🌱 „' + ex.name + '“ ins Beet „' + b0 + '“ gelegt'); }
        else dup.push(ex.name);
        return;
      }
      var bn = bedFor(p.beet), np = { name: cap(p.name), diag: '', todos: [], bed: bn, at: Date.now() };
      gp.push(np); if (bn) window.OPEN['b:' + bn] = true;
      undo.push(function () { var i = gp.indexOf(np); if (i > -1) gp.splice(i, 1); });
      lines.push('🌱 Pflanze „' + np.name + '“' + (bn ? ' im Beet „' + bn + '“' : '') + ' eingetragen');
    });
    (a.aufgaben || []).forEach(function (t) {
      var pf = t.pflanze ? findBy(gp, t.pflanze, function (x) { return x.name; }) : null;
      if (allTasks(pf).some(function (x) { return sameTask(x, t.text); })) { dup.push(t.text); return; }
      var it = { t: t.text, pri: t.prioritaet || 2, eff: t.aufwand || 2 };
      var when = t.datum ? new Date(t.datum + 'T12:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) : '';
      if (t.datum) { it.dd = t.datum; it.due = t.datum; }
      if (pf) { it.done = false; (pf.todos = pf.todos || []).push(it); undo.push(function () { var i = pf.todos.indexOf(it); if (i > -1) pf.todos.splice(i, 1); }); }
      else if (window.GH_TK) { it.dd = it.dd || today; it.due = it.due || today; window.GH_TK.push(it); undo.push(function () { var i = window.GH_TK.indexOf(it); if (i > -1) window.GH_TK.splice(i, 1); }); }
      else return;
      lines.push('📅 Aufgabe „' + t.text + '“' + (when ? ' (bis ' + when + ')' : '') + (pf ? ' bei „' + pf.name + '“' : ''));
    });
    if (!lines.length && !dup.length) return null;
    var added = lines.length > 0;
    if (added) persist();
    var body = added ? lines.concat(dup.length ? ['ℹ️ Schon vorhanden: ' + dup.join(', ')] : []) : [dup.join(', ')];
    return { r: 'n', t: (added ? '✅ Eingetragen:' : 'ℹ️ Das gibt es schon:') + '\n' + body.join('\n'), go: added, shop: shopAdded,
      undo: added ? function () { undo.slice().reverse().forEach(function (f) { f(); }); persist(); } : null };
  }
  function note(x) {
    var d = el('div', null, 'cb n'), row = el('div', null, 'cact');
    x.t.split('\n').forEach(function (l) { d.append(el('div', l)); });
    if (x.undo) { var u = el('button', '↩ Rückgängig', 'alt'); u.onclick = function () { x.undo(); x.undo = null; x.go = false; x.shop = false; x.t = '↩ Rückgängig gemacht.'; save(); render(); }; row.append(u); }
    if (x.go) { var g = el('button', '🌱 Mein Garten', 'alt'); g.onclick = function () { var b = $('bGarten'); if (b) b.click(); }; row.append(g); }
    if (x.shop) { var sb = el('button', '🛒 Einkaufsliste', 'alt'); sb.onclick = function () { if (window.GH_SHOP) window.GH_SHOP.open(); }; row.append(sb); }
    if (row.children.length) d.append(row);
    return d;
  }

  // ---------- Senden ----------
  async function send(text, viaMic, ui) {
    text = String(text == null ? q.value : text).trim();
    if (!text || busy) return;
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (listening) stopMic(true);
    if (!cur) { cur = { id: Date.now(), t: Date.now(), title: text.slice(0, 50), m: [] }; ST.chats.unshift(cur); }
    var chat = cur;
    chat.m.push({ r: 'u', t: text, ui: ui ? 1 : 0 });
    q.value = ''; fit(); stat.textContent = ''; render();
    busy = true; snd.disabled = true;
    var tp = el('div', null, 'cb a dots'); tp.innerHTML = '<i></i><i></i><i></i>'; box.append(tp); down();
    var ans = '', cut = false, ok = true, acts = null;
    try {
      var sm = await window.claude.use('sample'); if (!sm) throw 0;
      var hist = chat.m.filter(function (x) { return x.r !== 'n'; }).slice(0, -1).slice(-8).map(function (x) { return { role: x.r === 'u' ? 'user' : 'assistant', content: x.t }; });
      while (hist.length && hist[0].role !== 'user') hist.shift();
      var r = await sm(text, { modelTier: 'quick', maxTokens: 1100, raw: true, history: hist, system: sys(), actions: true });
      acts = r.actions || null; ans = clean(r.text) || (hasActs(acts) ? 'Ich habe das für Sie eingetragen.' : ''); cut = !!r.truncated; if (!ans) throw 0;
    } catch (e) { ok = false; }
    busy = false; snd.disabled = false;
    if (!ok) {
      chat.m.pop(); if (!chat.m.length) { ST.chats = ST.chats.filter(function (x) { return x !== chat; }); if (cur === chat) cur = null; }
      if (view === 'chat' && cur === chat || (view === 'chat' && !cur)) { render(); q.value = text; fit(); stat.textContent = 'Das hat nicht geklappt. Bitte prüfen Sie Ihr Internet. Ihre Frage steht wieder im Feld, tippen Sie auf ➤.'; }
      return;
    }
    chat.m.push({ r: 'a', t: ans, cut: cut }); var nt = apply(acts); if (nt) chat.m.push(nt); chat.t = Date.now(); save();
    if (cur === chat && view === 'chat') { render(); if (viaMic && window.speak) speak(ans); }
  }
  snd.onclick = function () { send(); };
  q.oninput = fit;
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  bNew.onclick = function () { cur = null; render(); q.focus(); };
  bHist.onclick = history;

  // ---------- Mikrofon ----------
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var MSG = {
    'not-allowed': 'Das Mikrofon ist nicht erlaubt. Erlauben Sie es in den Einstellungen Ihres Browsers oder Handys.',
    'service-not-allowed': 'Das Mikrofon ist nicht erlaubt. Erlauben Sie es in den Einstellungen Ihres Browsers oder Handys.',
    'no-speech': 'Ich habe nichts gehört. Tippen Sie auf das Mikrofon und sprechen Sie noch einmal.',
    'audio-capture': 'Es wurde kein Mikrofon gefunden.',
    'network': 'Die Spracherkennung braucht eine Internetverbindung.'
  };
  if (!SR) mic.style.display = 'none';
  function stopMic(abort) { if (rec) { try { abort ? rec.abort() : rec.stop(); } catch (e) {} } }
  mic.onclick = function () {
    if (listening) { stopMic(); return; }
    if (busy || !SR) return;
    if (window.speechSynthesis) speechSynthesis.cancel();
    var got = false, err = '';
    rec = new SR(); rec.lang = 'de-DE'; rec.interimResults = true; rec.continuous = false;
    rec.onstart = function () { listening = true; mic.classList.add('on'); stat.textContent = '🎤 Ich höre zu … Sprechen Sie jetzt. Zum Beenden tippen Sie noch einmal auf das Mikrofon.'; };
    rec.onresult = function (e) { var s = ''; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; if (s.trim()) { got = true; q.value = s; fit(); } };
    rec.onerror = function (e) { err = e.error || 'x'; };
    rec.onend = function () {
      listening = false; mic.classList.remove('on');
      if (err === 'aborted') { stat.textContent = ''; return; }
      if (err) { stat.textContent = MSG[err] || 'Die Spracherkennung hat nicht geklappt. Bitte tippen Sie Ihre Frage.'; return; }
      stat.textContent = '';
      if (got && q.value.trim()) send(q.value, true); else stat.textContent = MSG['no-speech'];
    };
    try { rec.start(); } catch (e) { stat.textContent = 'Die Spracherkennung hat nicht geklappt. Bitte tippen Sie Ihre Frage.'; }
  };

  $('bAsk').onclick = function () { show('ask-s'); render(); };
  render();
})();
