// Konto (E-Mail, Google), Einstellungs-Abfrage und Cloud-Sync für Gartenhelfer. Braucht Supabase (siehe supabase-config.js).
(function () {
  var C = window.GH_SB;
  if (!C || !C.url || !C.key || !window.supabase) return; // ohne Konfiguration läuft die App wie bisher
  var sb = supabase.createClient(String(C.url).trim().replace(/\/+$/, ''), String(C.key).trim());
  var KEYS = ['gset', 'gh2', 'gb', 'gs', 'gt', 'gstar', 'gz', 'gfd', 'gw', 'gl', 'gchat', 'gr', 'gmap'];
  var user = null, last = '', ready = false, started = false, card = null;
  var RECOV = /type=recovery/.test(location.hash);
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  function canon(o) { return JSON.stringify(KEYS.filter(function (k) { return k in o; }).map(function (k) { return [k, o[k]]; })); }
  function snap() { var o = {}; KEYS.forEach(function (k) { var v = localStorage.getItem(k); if (v !== null) o[k] = v; }); return o; }
  function wipe() { KEYS.filter(function (k) { return k !== 'gl'; }).concat(['gh_onb', 'gh_guest']).forEach(function (k) { localStorage.removeItem(k); }); sessionStorage.removeItem('ghPulled'); }
  function hide() { var o = $('ghAuth'); if (o) o.remove(); }
  function inp(type, ph, ac) { var i = el('input'); i.type = type; i.placeholder = ph; i.autocomplete = ac; i.className = 'ghi'; return i; }
  function layer() { hide(); var o = el('div'); o.id = 'ghAuth'; var w = el('div'); o.append(w); document.body.append(o); return w; }

  var st = el('style');
  st.textContent = '#ghAuth{position:fixed;inset:0;z-index:100;overflow:auto;background:var(--bg);color:var(--tx);padding:calc(20px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px))}#ghAuth>div{max-width:560px;margin:0 auto}.ghi{font:inherit;width:100%;padding:16px;border-radius:14px;border:2px solid var(--bd);background:var(--card);color:var(--tx);margin-bottom:12px}';
  document.head.append(st);
  if (!localStorage.getItem('gh_guest')) layer().append(el('p', 'Einen Moment …', 'sub'));

  // ---------- Cloud-Sync ----------
  async function push() {
    if (!user || !ready) return;
    var o = snap(), c = canon(o);
    if (c === last) return;
    var r = await sb.from('app_data').upsert({ user_id: user.id, data: o, updated_at: new Date().toISOString() });
    if (!r.error) last = c;
  }
  window.GH_PUSH = function () { return push(); };
  async function pull() {
    var r = await sb.from('app_data').select('data').eq('user_id', user.id).maybeSingle();
    if (r.error) { console.error(r.error); return 'err'; }
    if (!r.data) { last = ''; return 'new'; }
    var d = r.data.data || {};
    if (!sessionStorage.getItem('ghPulled')) { // pro Tab einmal: Cloud-Stand übernehmen
      sessionStorage.setItem('ghPulled', '1');
      var keepL = localStorage.getItem('gl');
      KEYS.forEach(function (k) { localStorage.removeItem(k); });
      Object.keys(d).forEach(function (k) { if (KEYS.indexOf(k) > -1) localStorage.setItem(k, d[k]); });
      if (keepL && !('gl' in d)) localStorage.setItem('gl', keepL);
      location.reload();
      return 'reload';
    }
    last = canon(d);
    return 'ok';
  }
  async function start(u) {
    if (started) return;
    started = true; user = u; hide(); acct();
    if (RECOV) { showAuth('pw'); return; }
    var p = await pull();
    if (p === 'reload' || p === 'err') return;
    if (p === 'new' && !localStorage.getItem('gh_onb')) { onboard(); return; }
    ready = true; push();
  }
  setInterval(push, 15000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) push(); });

  // Ist die Anmeldung mit Google in Supabase eingeschaltet? (Sonst zeigt Google eine Fehlerseite.)
  var gOn = null;
  function googleOn() {
    if (gOn) return gOn;
    var C = window.GH_SB || {};
    gOn = fetch(C.url + '/auth/v1/settings', { headers: { apikey: C.key } }).then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (j) { return !!(j && j.external && j.external.google); }).catch(function () { return false; });
    return gOn;
  }
  function authError() {
    var q = new URLSearchParams((location.hash || '').replace(/^#/, '') + '&' + (location.search || '').replace(/^\?/, ''));
    var e = q.get('error_description'); if (!e) return '';
    try { history.replaceState(null, '', location.pathname); } catch (x) {}
    return 'Die Anmeldung hat nicht geklappt: ' + e.replace(/\+/g, ' ');
  }
  // ---------- Anmelden / Registrieren ----------
  function showAuth(m) {
    var w = layer();
    var em = inp('email', 'E-Mail-Adresse', 'email');
    var pw = inp('password', 'Passwort (mindestens 6 Zeichen)', m === 'in' ? 'current-password' : 'new-password');
    var msg = el('p', null, 'note');
    var go = el('button', m === 'in' ? 'Anmelden' : m === 'up' ? 'Konto erstellen' : 'Neues Passwort speichern');
    w.append(el('h1', '🌿 Gartenhelfer'), el('p', m === 'pw' ? 'Bitte wählen Sie ein neues Passwort.' : m === 'in' ? 'Melden Sie sich an, dann ist Ihr Garten auf jedem Gerät da.' : 'Erstellen Sie Ihr Konto. Das dauert nur eine Minute.', 'sub'));
    if (window.GH_LANGROW) w.append(window.GH_LANGROW());
    if (m !== 'pw') {
      var g = el('button', 'Mit Google weitermachen', 'alt');
      g.onclick = function () { sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } }); };
      var orr = el('p', 'oder mit E-Mail', 'note'); g.style.display = orr.style.display = 'none';
      googleOn().then(function (on) { if (on) g.style.display = orr.style.display = ''; });
      w.append(g, orr, em);
    }
    w.append(pw, msg, go);
    var ae = authError(); if (ae) msg.textContent = ae;
    go.onclick = async function () {
      msg.textContent = '';
      var e = em.value.trim(), p = pw.value, r;
      if (m !== 'pw' && !e) { msg.textContent = 'Bitte tragen Sie Ihre E-Mail-Adresse ein.'; return; }
      if (p.length < 6) { msg.textContent = 'Das Passwort braucht mindestens 6 Zeichen.'; return; }
      go.disabled = true;
      try {
        if (m === 'in') r = await sb.auth.signInWithPassword({ email: e, password: p });
        else if (m === 'up') r = await sb.auth.signUp({ email: e, password: p, options: { emailRedirectTo: location.origin } });
        else r = await sb.auth.updateUser({ password: p });
      } catch (x) { r = { error: x }; }
      go.disabled = false;
      if (r.error) { msg.textContent = m === 'in' ? 'E-Mail oder Passwort stimmt nicht.' : /already/i.test(r.error.message) ? 'Zu dieser E-Mail gibt es schon ein Konto. Bitte melden Sie sich an.' : 'Das hat nicht geklappt: ' + r.error.message; return; }
      if (m === 'up' && !r.data.session) { showCode('signup', e); return; }
      if (m === 'pw') { RECOV = false; started = false; start(user); }
    };
    if (m === 'pw') return;
    var sw = el('button', m === 'in' ? 'Neu hier? Konto erstellen' : 'Schon ein Konto? Anmelden', 'alt');
    sw.onclick = function () { showAuth(m === 'in' ? 'up' : 'in'); };
    w.append(sw);
    if (m === 'in') {
      var fg = el('button', 'Passwort vergessen?', 'alt');
      fg.onclick = async function () {
        var e = em.value.trim();
        if (!e) { msg.textContent = 'Tragen Sie oben Ihre E-Mail-Adresse ein.'; return; }
        await sb.auth.resetPasswordForEmail(e);
        showCode('recovery', e);
      };
      w.append(fg);
    }
    var no = el('button', 'Ohne Konto weitermachen', 'alt');
    no.onclick = function () { localStorage.setItem('gh_guest', '1'); hide(); acct(); };
    w.append(no);
  }

  // ---------- Bestätigung mit Code aus der E-Mail ----------
  function showCode(kind, email) {
    var w = layer(), cd = inp('text', 'Code aus der E-Mail', 'one-time-code'), msg = el('p', null, 'note'), go = el('button', 'Bestätigen');
    cd.inputMode = 'numeric'; cd.maxLength = 10;
    w.append(el('h1', kind === 'signup' ? '📧 E-Mail bestätigen' : '🔑 Passwort zurücksetzen'), el('p', 'Wir haben einen Code an ' + email + ' geschickt. Bitte tippen Sie ihn hier ein.', 'sub'));
    if (window.GH_LANGROW) w.append(window.GH_LANGROW());
    w.append(cd, msg, go);
    go.onclick = async function () {
      var t = cd.value.replace(/\s/g, '');
      if (t.length < 6) { msg.textContent = 'Bitte geben Sie den ganzen Code ein.'; return; }
      go.disabled = true;
      if (kind === 'recovery') RECOV = true;
      var r = await sb.auth.verifyOtp({ email: email, token: t, type: kind === 'recovery' ? 'recovery' : 'email' });
      if (r.error && kind === 'signup') r = await sb.auth.verifyOtp({ email: email, token: t, type: 'signup' });
      go.disabled = false;
      if (r.error) { if (kind === 'recovery') RECOV = false; msg.textContent = 'Der Code stimmt nicht oder ist abgelaufen.'; }
    };
    var again = el('button', 'Code erneut senden', 'alt');
    again.onclick = async function () {
      if (kind === 'signup') await sb.auth.resend({ type: 'signup', email: email }); else await sb.auth.resetPasswordForEmail(email);
      msg.textContent = 'Wir haben Ihnen einen neuen Code geschickt.';
    };
    var back = el('button', '← Zurück', 'alt'); back.onclick = function () { showAuth('in'); };
    w.append(again, back);
  }

  // ---------- Einstellungs-Abfrage nach der Registrierung ----------
  var DEF = { name: '', theme: 'auto', rate: 0.9, auto: 1, rem: 1, reg: '', erf: '', col: 'g', con: 0, fnt: '', lh: 1.5, hero: 1, gz: 1 };
  var YN = [['Ja', 1], ['Nein', 0]];
  var Q = [
    ['name', 'Wie heißen Sie?', 'text'],
    ['reg', 'Wo liegt Ihr Garten? Tippen Sie die ersten Buchstaben Ihres Ortes oder Ihrer Region ein.', 'reg'],
    ['erf', 'Wie viel Erfahrung haben Sie im Garten?', [['Lieber nicht sagen', ''], ['Anfänger', 'Anfänger'], ['Etwas', 'mit etwas Erfahrung'], ['Viel', 'sehr erfahren']]],
    ['gz', 'Wie groß soll die Schrift sein?', [['Normal', 1], ['Groß', 1.2], ['Sehr groß', 1.4]]],
    ['theme', 'Hell oder dunkel?', [['Automatisch', 'auto'], ['Hell', 'light'], ['Dunkel', 'dark']]],
    ['col', 'Welche Farbe gefällt Ihnen?', [['🌿 Grün', 'g'], ['💧 Blau', 'b'], ['🌸 Rosa', 'r'], ['🍊 Orange', 'o']]],
    ['con', 'Wie stark soll der Kontrast sein?', [['Normal', 0], ['Hoch', 1], ['☀️ Sonne', 2]]],
    ['fnt', 'Welche Schriftart?', [['Standard', ''], ['Mit Serifen', 'Georgia,serif'], ['Sehr klar', 'Verdana,Tahoma,sans-serif']]],
    ['lh', 'Wie viel Abstand zwischen den Zeilen?', [['Normal', 1.5], ['Weit', 1.8], ['Sehr weit', 2.1]]],
    ['hero', 'Startbild mit Tipp oben anzeigen?', YN],
    ['rate', 'Wie schnell soll vorgelesen werden?', [['Langsam', 0.7], ['Normal', 0.9], ['Schneller', 1.1]]],
    ['auto', 'Foto-Ergebnis automatisch vorlesen?', YN],
    ['rem', 'Erinnerungen auf der Startseite anzeigen?', YN]
  ];
  function onboard() {
    var A = Object.assign({}, DEF), i = 0, w = layer();
    try { Object.assign(A, JSON.parse(localStorage.getItem('gset') || '{}')); } catch (e) {}
    A.gz = +localStorage.getItem('gz') || 1;
    var done = false;
    async function fin() {
      if (done) return; done = true;
      var gz = A.gz || 1; delete A.gz;
      localStorage.setItem('gset', JSON.stringify(A));
      localStorage.setItem('gz', String(gz));
      localStorage.setItem('gh_onb', '1');
      ready = true; await push(); location.reload();
    }
    function draw() {
      w.textContent = '';
      if (i >= Q.length) {
        var f = el('button', 'Los geht’s'); f.onclick = fin;
        w.append(el('h1', '🎉 Fertig!'), el('p', 'Ihre Einstellungen sind gespeichert. Sie können alles später unter ⚙️ ändern.', 'sub'), f);
        return;
      }
      var q = Q[i], k = q[0], bar = el('div', null, 'bar'), bi = el('i');
      bi.style.width = Math.round(100 * i / Q.length) + '%'; bar.append(bi);
      w.append(el('p', 'Frage ' + (i + 1) + ' von ' + Q.length, 'note'), bar, el('h2', q[1]));
      function nx() { i++; draw(); }
      if (q[2] === 'text' || q[2] === 'reg') {
        var t;
        if (q[2] === 'text') { t = inp('text', 'Ihr Vorname', 'given-name'); t.maxLength = 20; t.value = A.name || ''; }
        else t = window.regSel(A.reg, function (v) { A.reg = v; });
        var ok = el('button', 'Weiter');
        ok.onclick = function () { if (q[2] === 'text') A.name = t.value.trim().slice(0, 20); nx(); };
        w.append(t, ok);
      } else {
        var seg = el('div', null, 'seg');
        q[2].forEach(function (o) {
          var b = el('button', o[0], 'alt' + (A[k] === o[1] ? ' on' : ''));
          b.onclick = function () { A[k] = o[1]; if (k === 'gz') document.body.style.zoom = o[1]; nx(); };
          seg.append(b);
        });
        w.append(seg);
      }
      var row = el('div');
      if (i > 0) { var bk = el('button', '← Zurück', 'back'); bk.onclick = function () { i--; draw(); }; row.append(bk); }
      var sk = el('button', 'Überspringen', 'back'); sk.onclick = nx; row.append(sk);
      w.append(row);
    }
    draw();
  }

  // ---------- Konto-Karte in den Einstellungen ----------
  function acct() {
    var sd = $('sDel'); if (!sd) return;
    if (!card) { card = el('div', null, 'card'); sd.parentNode.before(card); }
    card.textContent = '';
    card.append(el('h3', '👤 Mein Konto'));
    var b;
    if (user) {
      card.append(el('p', 'Angemeldet als ' + (user.email || 'Ihr Konto') + '. Ihre Daten werden gesichert und sind auf jedem Gerät da.', 'note'));
      b = el('button', 'Abmelden', 'alt');
      b.onclick = async function () { await push(); await sb.auth.signOut(); wipe(); location.reload(); };
    } else {
      card.append(el('p', 'Sie nutzen die App ohne Konto. Ihre Daten bleiben nur auf diesem Gerät.', 'note'));
      b = el('button', 'Anmelden oder Konto erstellen');
      b.onclick = function () { localStorage.removeItem('gh_guest'); showAuth('in'); };
    }
    card.append(b);
    if (user) {
      var dz = el('button', 'Konto löschen', 'alt warn'), msg = el('p', '', 'note');
      function reset() { dz.dataset.s = ''; dz.textContent = 'Konto löschen'; }
      dz.onclick = async function () {
        if (dz.dataset.s !== '1') { dz.dataset.s = '1'; dz.textContent = 'Wirklich löschen? Das geht nicht rückgängig.'; msg.textContent = 'Ihre E-Mail-Adresse und alle gesicherten Daten werden gelöscht.'; setTimeout(function () { reset(); msg.textContent = ''; }, 6000); return; }
        dz.disabled = true; dz.textContent = 'Wird gelöscht …'; msg.textContent = '';
        try {
          var ss = (await sb.auth.getSession()).data.session;
          var r = await fetch('/api/delete-account', { method: 'POST', headers: { Authorization: 'Bearer ' + (ss ? ss.access_token : '') } });
          if (!r.ok) throw new Error('HTTP ' + r.status);
        } catch (e) { dz.disabled = false; reset(); msg.textContent = 'Das Löschen hat nicht geklappt. Bitte versuchen Sie es später noch einmal oder schreiben Sie uns (siehe Datenschutz).'; return; }
        try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
        Object.keys(localStorage).filter(function (k) { return /^sb-/.test(k); }).forEach(function (k) { localStorage.removeItem(k); });
        wipe(); location.reload();
      };
      card.append(dz, msg);
    }
    if (window.GH_LEGAL_LINKS) card.append(window.GH_LEGAL_LINKS(el));
  }
  acct();

  sb.auth.onAuthStateChange(function (ev, s) {
    setTimeout(function () {
      if (s && s.user) { if (!started) start(s.user); }
      else if (ev === 'INITIAL_SESSION') { if (localStorage.getItem('gh_guest')) hide(); else showAuth('in'); }
    }, 0);
  });
})();
