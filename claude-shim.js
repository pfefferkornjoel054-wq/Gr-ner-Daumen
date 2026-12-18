// Verbindet die App mit dem eigenen Server (/api/claude) statt mit der Claude-Oberfläche.
(function () {
  var ENDPOINT = '/api/claude';
  function b64(blob) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1]); };
      r.onerror = no;
      r.readAsDataURL(blob);
    });
  }
  // Anmeldung aus dem Speicher lesen, falls das Konto-Modul noch nicht geladen ist (KI-Anfragen gleich beim Start)
  function savedToken() {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (/^sb-.+-auth-token$/.test(k)) { try { return JSON.parse(localStorage.getItem(k)).access_token || ''; } catch (e) {} }
    }
    return '';
  }
  async function call(prompt, opts, json) {
    opts = opts || {};
    var LN = { en: 'Englisch', fr: 'Französisch', it: 'Italienisch', tr: 'Türkisch' }, ln = LN[localStorage.getItem('gl')];
    if (ln && !opts.raw) prompt += '\n\nWICHTIG: Schreibe alle Texte deiner Antwort auf ' + ln + '. Nur wenn du das JSON-Feld "diagnose" ausfüllst und die Pflanze gesund ist, schreibe dort exakt das deutsche Wort gesund.';
    var imgs = [];
    for (var i = 0; i < (opts.images || []).length; i++) {
      var bl = await opts.images[i]; // kann auch ein Foto aus dem Bildspeicher sein (Promise)
      imgs.push({ media_type: bl.type || 'image/jpeg', data: await b64(bl) });
    }
    var headers = { 'Content-Type': 'application/json' };
    try { var tk = window.GH_TOKEN ? await window.GH_TOKEN() : savedToken(); if (tk) headers.Authorization = 'Bearer ' + tk; } catch (e) {}
    var r = await fetch(ENDPOINT, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ prompt: prompt, images: imgs, tier: opts.modelTier === 'quick' ? 'quick' : 'standard', json: json, max: opts.maxTokens, history: opts.history, system: opts.system, actions: !!opts.actions })
    });
    if (r.status === 429) {
      var info = {}; try { info = await r.json(); } catch (e) {}
      var msg = info.code === 'guest' ? 'Ohne Konto sind heute keine KI-Fragen mehr frei. Mit einem kostenlosen Konto geht es weiter.'
        : info.code === 'daily' ? 'Für heute sind alle KI-Fragen aufgebraucht. Morgen geht es weiter.'
        : 'Gerade kommen zu viele Anfragen. Bitte versuchen Sie es gleich noch einmal.';
      if (window.toast) window.toast(msg);
      var er = new Error(msg); er.limit = true; throw er;
    }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  var sample = async function (prompt, opts) { var d = await call(prompt, opts, false); return { text: d.text, truncated: !!d.truncated, actions: d.actions || null }; };
  sample.json = async function (prompt, opts) { return (await call(prompt, opts, true)).data; };
  window.claude = { use: async function (n) { return n === 'sample' ? sample : null; } };
})();
