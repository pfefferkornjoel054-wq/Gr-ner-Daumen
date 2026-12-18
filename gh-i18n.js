// Mehrsprachigkeit: Die App ist auf Deutsch geschrieben. Für andere Sprachen übersetzt die KI die Texte einmal
// und speichert sie auf dem Gerät. Die KI-Antworten selbst kommen direkt in der gewählten Sprache (siehe claude-shim.js).
(function () {
  var L = [['de', 'Deutsch', 'de-DE'], ['en', 'English', 'en-GB'], ['fr', 'Français', 'fr-FR'], ['it', 'Italiano', 'it-IT'], ['tr', 'Türkçe', 'tr-TR']];
  var NAME = { en: 'Englische', fr: 'Französische', it: 'Italienische', tr: 'Türkische' };
  var cur = L.filter(function (x) { return x[0] === localStorage.getItem('gl'); })[0] || L[0];
  var lang = cur[0], loc = cur[2], NOTR = {};
  L.forEach(function (x) { NOTR[x[1]] = 1; });
  document.documentElement.lang = lang;

  function setLang(c) {
    localStorage.setItem('gl', c);
    Promise.resolve(window.GH_PUSH && window.GH_PUSH()).catch(function () {}).then(function () { location.reload(); });
  }
  window.GH_LANGROW = function () {
    var r = document.createElement('div'); r.className = 'seg';
    L.forEach(function (x) {
      var b = document.createElement('button'); b.textContent = x[1]; b.className = 'alt' + (x[0] === lang ? ' on' : '');
      b.onclick = function () { setLang(x[0]); }; r.append(b);
    });
    return r;
  };
  var sd = document.getElementById('sDel');
  if (sd) {
    var c = document.createElement('div'); c.className = 'card';
    var h = document.createElement('h3'); h.textContent = '🌐 Sprache';
    var n = document.createElement('p'); n.className = 'note'; n.textContent = 'Die App wird übersetzt, und die KI antwortet in dieser Sprache.';
    c.append(h, window.GH_LANGROW(), n); sd.parentNode.before(c);
  }
  window.GH_T = function (t) { return t; }; // Übersetzen für Texte außerhalb der Seite (z. B. Hinweisfenster)
  if (lang === 'de') return;

  // Datum und Sprachausgabe in der gewählten Sprache
  var od = Date.prototype.toLocaleDateString;
  Date.prototype.toLocaleDateString = function (l, o) { return od.call(this, l === 'de-DE' ? loc : l, o); };
  ['SpeechSynthesisUtterance', 'SpeechRecognition', 'webkitSpeechRecognition'].forEach(function (nm) {
    var K = window[nm], d = K && Object.getOwnPropertyDescriptor(K.prototype, 'lang');
    if (d && d.set) Object.defineProperty(K.prototype, 'lang', { get: d.get, configurable: true, set: function (v) { d.set.call(this, v === 'de-DE' ? loc : v); } });
  });

  // Datum oben in der gewählten Sprache (wurde vor diesem Skript auf Deutsch gesetzt)
  ['datum', 'hdate'].forEach(function (id) { var e = document.getElementById(id); if (e) { e.textContent = new Date().toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }); e.setAttribute('translate', 'no'); } });
  // Übersetzung der Oberfläche
  var CK = 'gtr_' + lang, cache = {}, pend = {}, fail = {}, busy = false, tm = 0, t2 = 0, seen = new WeakMap(), seenP = new WeakMap();
  try { cache = JSON.parse(localStorage.getItem(CK) || '{}'); } catch (e) {}
  // Fertige Übersetzungen der festen Texte: sofort da, ohne Server
  var DICT = {};
  try { var x = new XMLHttpRequest(); x.open('GET', '/i18n/' + lang + '.json', false); x.send(); if (x.status === 200) DICT = JSON.parse(x.responseText) || {}; } catch (e) {}
  Object.keys(DICT).forEach(function (k) { cache[k] = DICT[k]; });
  // Sätze mit Namen darin
  var W = {
    gm: { en: 'Good morning', fr: 'Bonjour', it: 'Buongiorno', tr: 'Günaydın' }, gt: { en: 'Good afternoon', fr: 'Bonjour', it: 'Buongiorno', tr: 'İyi günler' }, ga: { en: 'Good evening', fr: 'Bonsoir', it: 'Buonasera', tr: 'İyi akşamlar' },
    add: { en: '$ has been added. Its care plan will appear in the plan shortly.', fr: '$ est ajoutée. Le plan d\'entretien apparaîtra bientôt.', it: '$ è stata aggiunta. Il piano di cura comparirà a breve.', tr: '$ eklendi. Bakım planı birazdan planda görünecek.' },
    where: { en: 'Where is $?', fr: 'Où se trouve $ ?', it: 'Dove si trova $?', tr: '$ nerede duruyor?' },
    photo: { en: '📷 New photo of $', fr: '📷 Nouvelle photo de $', it: '📷 Nuova foto di $', tr: '📷 $ için yeni fotoğraf' },
    pl1: { en: 'plant', fr: 'plante', it: 'pianta', tr: 'bitki' }, pl2: { en: 'plants', fr: 'plantes', it: 'piante', tr: 'bitki' },
    wk: { en: 'Week from $1 to $2', fr: 'Semaine du $1 au $2', it: 'Settimana dal $1 al $2', tr: '$1 – $2 haftası' },
    acc: { en: 'Signed in as $. Your data is backed up and available on every device.', fr: 'Connecté en tant que $. Vos données sont sauvegardées et disponibles sur tous vos appareils.', it: 'Accesso come $. I tuoi dati sono salvati e disponibili su ogni dispositivo.', tr: '$ olarak giriş yapıldı. Verileriniz yedeklenir ve her cihazda kullanılabilir.' },
    rem: { en: '🔔 Reminder: $', fr: '🔔 Rappel : $', it: '🔔 Promemoria: $', tr: '🔔 Hatırlatma: $' },
    did: { en: 'Have you done this yet? $', fr: 'L\'avez-vous déjà fait ? $', it: 'L\'hai già fatto? $', tr: 'Bunu yaptınız mı? $' }
  };
  function nm(n) { var r = /^(🏠 )(.+)$/.exec(n); if (r) return r[1] + (DICT[r[2]] || r[2]); return DICT[n] || n; }
  function rule(c) {
    var m;
    if ((m = /^(Guten Morgen|Guten Tag|Guten Abend)(, (.+))?!$/.exec(c))) return W[m[1] === 'Guten Morgen' ? 'gm' : m[1] === 'Guten Tag' ? 'gt' : 'ga'][lang] + (m[3] ? ', ' + m[3] : '') + '!';
    if ((m = /^(.+) ist angelegt\. Der Pflegeplan erscheint gleich im Plan\.$/.exec(c))) return W.add[lang].replace('$', nm(m[1]));
    if ((m = /^Wo steht (.+)\?$/.exec(c))) return W.where[lang].replace('$', nm(m[1]));
    if ((m = /^📷 Neues Foto von (.+)$/.exec(c))) return W.photo[lang].replace('$', nm(m[1]));
    if ((m = /^(🟫 )?(.+) · \{#\} (Pflanze|Pflanzen)(\s+[▴▾])?$/.exec(c))) return (m[1] || '') + nm(m[2]) + ' · {#} ' + W[m[3] === 'Pflanze' ? 'pl1' : 'pl2'][lang] + (m[4] || '');
    if ((m = /^Woche vom (.+) bis (.+)$/.exec(c))) return W.wk[lang].replace('$1', m[1]).replace('$2', m[2]);
    if ((m = /^Angemeldet als (.+)\. Ihre Daten werden gesichert und sind auf jedem Gerät da\.$/.exec(c))) return W.acc[lang].replace('$', m[1]);
    if ((m = /^🔔 Erinnerung: (.+)$/.exec(c))) return W.rem[lang].replace('$', nm(m[1]));
    if ((m = /^Haben Sie das schon erledigt\? (.+)$/.exec(c))) return W.did[lang].replace('$', DICT[m[1]] || m[1]);
    if ((m = /^(🔒|🏅|⬜) (.+)$/.exec(c)) && !DICT[c]) return m[1] + ' ' + (DICT[m[2]] || m[2]);
    if ((m = /^Woche ab (.+)$/.exec(c))) return lang === 'tr' ? m[1] + ' haftası' : { en: 'Week from ', fr: 'Semaine du ', it: 'Settimana dal ' }[lang] + m[1];
    if ((m = /^(🌱|🟫) (.+)$/.exec(c)) && c.indexOf(' · ') < 0) return m[1] + ' ' + nm(m[2]);
    if (c.indexOf(' · ') > 0) { var ps = c.split(' · '), ch = false; ps = ps.map(function (x) { var y = DICT[x] || rule(x); if (y && y !== x) { ch = true; return y; } return x; }); if (ch) return ps.join(' · '); }
    return '';
  }
  function save() { try { localStorage.setItem(CK, JSON.stringify(cache)); } catch (e) { cache = {}; } }
  window.GH_T = function (t) { var q = norm(String(t)), h = cache[q[0]] || rule(q[0]); return h ? back(h, q[1]) : t; };
  function norm(s) { var nums = []; return [s.replace(/\d+(?:[.,]\d+)?/g, function (m) { nums.push(m); return '{#}'; }), nums]; }
  function back(t, nums) { var i = 0; return t.replace(/\{#\}/g, function () { return i < nums.length ? nums[i++] : ''; }); }
  function handle(map, key, val, set) {
    var e = map.get(key); if (e && e.o === val) return;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(val), core = m[2];
    if (core.length < 2 || !/[A-Za-zÄÖÜäöüß]{2}/.test(core) || NOTR[core]) return;
    var q = norm(core), hit = cache[q[0]];
    if (!hit) { var rr = rule(q[0]); if (rr) { hit = cache[q[0]] = rr; } }
    if (hit) { var out = m[1] + back(hit, q[1]) + m[3]; set(out); map.set(key, { o: out }); }
    else { pend[q[0]] = 1; clearTimeout(tm); tm = setTimeout(flush, 400); }
  }
  function scan() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) || (n.parentNode.closest && n.parentNode.closest('[translate="no"]'))) continue;
      (function (nd) { handle(seen, nd, nd.data, function (o) { nd.data = o; }); })(n);
    }
    Array.prototype.forEach.call(document.querySelectorAll('[placeholder]'), function (el) {
      handle(seenP, el, el.getAttribute('placeholder'), function (o) { el.setAttribute('placeholder', o); });
    });
  }
  async function flush() {
    if (busy) return;
    var keys = [], tot = 0, k;
    for (k in pend) { if (keys.length >= 40 || tot + k.length > 3500) break; keys.push(k); tot += k.length; }
    if (!keys.length) return;
    busy = true; var wait = 300;
    try {
      var sm = await window.claude.use('sample');
      var r = await sm.json('Übersetze diese kurzen Texte einer Garten-App für Senioren aus dem Deutschen ins ' + NAME[lang] + '. Behalte Emojis, {#}-Platzhalter, Satzzeichen und Zeilenumbrüche bei, lasse Eigennamen unverändert und gib Texte, die schon in der Zielsprache sind, unverändert zurück. Antworte NUR mit einem JSON-Array aus Strings, in gleicher Reihenfolge und Länge: ' + JSON.stringify(keys), { modelTier: 'quick', maxTokens: 2500, raw: true });
      if (!Array.isArray(r) || r.length !== keys.length) throw 0;
      keys.forEach(function (x, i) { if (typeof r[i] === 'string' && r[i]) cache[x] = r[i]; delete pend[x]; });
      save();
    } catch (e) {
      wait = 3000;
      keys.forEach(function (x) { fail[x] = (fail[x] || 0) + 1; if (fail[x] > 2) delete pend[x]; });
    }
    busy = false; scan();
    if (Object.keys(pend).length) setTimeout(flush, wait);
  }
  new MutationObserver(function () { clearTimeout(t2); t2 = setTimeout(scan, 150); })
    .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder'] });
  scan();
})();
