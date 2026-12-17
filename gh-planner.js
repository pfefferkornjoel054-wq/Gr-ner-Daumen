// Gartenhelfer – Planer: animierte Garten- und Wohnungsansicht, Pflanzen-Zeichner, Möblierung,
// aufgeräumte Garten-Seite und "Heute zu tun" auf der Startseite.
// Daten: localStorage 'gmap' (wird mit dem Konto synchronisiert). Beete und Räume bleiben in 'gb'.
(function () {
  'use strict';
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  var NS = 'http://www.w3.org/2000/svg';
  var RM = /^🏠\s*/;
  function isRoom(b) { return typeof b === 'string' && b.indexOf('🏠') === 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function snap(v, s) { s = s || 0.25; return Math.round(v / s) * s; }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function uid() { return 'i' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
  function isPro() { return localStorage.getItem('gpro') === '1'; }
  function toast(t) { if (window.toast) window.toast(t); }
  function persistApp() { try { if (window.save2) window.save2(); if (window.saveX) window.saveX(); } catch (e) {} }

  // ---------- Daten ----------
  var M;
  function load() {
    try { M = JSON.parse(localStorage.getItem('gmap') || 'null'); } catch (e) { M = null; }
    if (!M || typeof M !== 'object') M = {};
    M.out = M.out || { W: 10, H: 8, items: [] };
    M.in = M.in || { W: 10, H: 10, items: [], walls: [] };
    if (!M.in.walls.length && !M.in.init) { var W = M.in.W, H = M.in.H; M.in.walls = [[0, 0, W, 0], [W, 0, W, H], [W, H, 0, H], [0, H, 0, 0]]; M.in.init = 1; }
    M.looks = M.looks || {};
  }
  function save() { try { localStorage.setItem('gmap', JSON.stringify(M)); } catch (e) {} }
  load();
  window.GH_MAP = function () { return M; };
  window.GH_PLANT_SVG = function (name, pot) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + plantSprite(name, hash(name), pot, true) + '</svg>'; };

  // ---------- Pflanzen-Aussehen ----------
  var FORMS = ['aufrecht', 'busch', 'rosette', 'monstera', 'halme', 'kaktus', 'baum', 'blume', 'ranke'];
  var DICT = [
    [/monstera|fensterblatt/, { f: 'monstera', g: '#2f6b3a', h: 1.2 }],
    [/philodendron|efeutute|pothos|efeu|ranke|hängepflanze/, { f: 'ranke', g: '#4f8a3c', h: 0.6 }],
    [/ficus|gummibaum|birkenfeige|zitronenbaum|olivenbaum|palme|yucca|drachenbaum/, { f: 'baum', g: '#2d5a32', h: 1.6 }],
    [/kaktus|kakteen|opuntie/, { f: 'kaktus', g: '#5f8f4a', h: 0.45 }],
    [/aloe|sukkulente|echeveria|hauswurz|geldbaum/, { f: 'rosette', g: '#7fa58a', h: 0.3 }],
    [/orchidee/, { f: 'blume', g: '#3f7a3a', b: '#d98cc6', h: 0.5 }],
    [/bogenhanf|sansevier|schwiegermutter|grünlilie|zwiebel|lauch|schnittlauch|gras|bambus|karotte|möhre|knoblauch/, { f: 'halme', g: '#3f7a3a', h: 0.6 }],
    [/farn/, { f: 'rosette', g: '#4e8b3f', h: 0.6 }],
    [/tomate/, { f: 'aufrecht', g: '#3f7d34', fr: '#d9432f', h: 1.4 }],
    [/paprika|chili|peperoni/, { f: 'aufrecht', g: '#3f7d34', fr: '#e0a21c', h: 0.8 }],
    [/gurke|zucchini|kürbis/, { f: 'busch', g: '#4b8a3a', fr: '#e08a1c', h: 0.6 }],
    [/salat|kohl|mangold|spinat/, { f: 'rosette', g: '#8bbf5a', h: 0.3 }],
    [/erdbeer/, { f: 'rosette', g: '#3f7d34', fr: '#d8343d', h: 0.25 }],
    [/lavendel/, { f: 'busch', g: '#7c9a7a', b: '#8d7cc9', h: 0.6 }],
    [/basilikum|minze|petersilie|thymian|rosmarin|salbei|oregano|kräuter|dill/, { f: 'aufrecht', g: '#4f9a3c', h: 0.4 }],
    [/rose/, { f: 'busch', g: '#2f6b3a', b: '#c9334f', h: 1.0 }],
    [/hortensie/, { f: 'busch', g: '#3d7a3d', b: '#8aa8de', h: 1.0 }],
    [/flieder/, { f: 'busch', g: '#3d7a3d', b: '#a98bd1', h: 2.0 }],
    [/tulpe/, { f: 'blume', g: '#4f8a3c', b: '#e2453c', h: 0.4 }],
    [/sonnenblume/, { f: 'blume', g: '#4f8a3c', b: '#f2b927', h: 2.0 }],
    [/dahlie|lilie|narzisse|geranie|pelargonie|petunie|margerite|aster|blume/, { f: 'blume', g: '#4f8a3c', b: '#e07a9a', h: 0.5 }],
    [/kartoffel|bohne|erbse|mais/, { f: 'aufrecht', g: '#4b8a3a', h: 0.8 }],
    [/apfel|birne|kirsch|zwetschge|pflaume|obstbaum|baum|ahorn|buche|eiche/, { f: 'baum', g: '#3f7a35', fr: '#c8322f', h: 3 }],
    [/johannisbeer|himbeer|heidelbeer|stachelbeer|beere/, { f: 'busch', g: '#3f7a35', fr: '#b0283c', h: 1.2 }],
    [/buchs|strauch|hecke|thuja/, { f: 'busch', g: '#2f6b3a', h: 1.0 }]
  ];
  function lookKey(n) { return String(n || '').toLowerCase().trim(); }
  function localLook(name) {
    var k = lookKey(name);
    for (var i = 0; i < DICT.length; i++) if (DICT[i][0].test(k)) return Object.assign({}, DICT[i][1]);
    var r = rng(hash(k));
    return { f: ['busch', 'aufrecht', 'rosette', 'blume'][Math.floor(r() * 4)], g: '#3f7a3a', h: 0.6 };
  }
  function look(name) { return M.looks[lookKey(name)] || localLook(name); }
  function hex(v) { return /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : ''; }
  // KI verfeinert das Aussehen (Form, Farben, Höhe). Ohne KI bleibt die lokale Zeichnung.
  function refineLook(name, done) {
    var k = lookKey(name);
    if (M.looks[k] || typeof window.ai !== 'function') { if (done) done(); return; }
    window.ai('Pflanze: "' + name + '". Beschreibe ihr Aussehen für eine kleine Zeichnung. Antworte NUR mit JSON: {"form":eines von ' + JSON.stringify(FORMS) +
      ',"gruen":"#hex der Blattfarbe","bluete":"#hex der Blütenfarbe oder leer","frucht":"#hex der Fruchtfarbe oder leer","hoehe":Zahl in Metern als ausgewachsene Höhe}',
      { json: true, cache: true, modelTier: 'quick' }).then(function (r) {
      if (!r || FORMS.indexOf(r.form) < 0) return;
      M.looks[k] = { f: r.form, g: hex(r.gruen) || '#3f7a3a', b: hex(r.bluete), fr: hex(r.frucht), h: clamp(+r.hoehe || 0.6, 0.1, 12) };
      save(); if (done) done();
    }).catch(function () {});
  }

  function shade(c, p) { var n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; function f(x) { return clamp(Math.round(x + (p > 0 ? (255 - x) * p : x * p)), 0, 255); } return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
  // Zeichnet eine Pflanze in ein Feld 0..100 (Fuß bei 50/97). pot = im Topf.
  function plantArt(L, seed, pot) {
    var r = rng(seed), g = L.g || '#3f7a3a', g2 = shade(g, .22), g3 = shade(g, -.25), s = '', by = pot ? 74 : 97, i, a, x, y;
    var leaf = function (cx, cy, rx, ry, rot, col) { return '<ellipse cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" transform="rotate(' + rot.toFixed(0) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')" fill="' + col + '"/>'; };
    switch (L.f) {
      case 'aufrecht':
        s += '<path d="M50 ' + by + ' C48 ' + (by - 25) + ' 52 ' + (by - 45) + ' 50 ' + (by - 62) + '" stroke="' + g3 + '" stroke-width="2.4" fill="none"/>';
        for (i = 0; i < 7; i++) { y = by - 10 - i * 8; a = i % 2 ? 1 : -1; s += leaf(50 + a * 9, y, 10 - i * .6, 4.6, a * 30, i % 2 ? g : g2); }
        if (L.fr) for (i = 0; i < 4; i++) s += '<circle cx="' + (42 + r() * 16).toFixed(1) + '" cy="' + (by - 14 - r() * 40).toFixed(1) + '" r="' + (3.4 + r() * 1.6).toFixed(1) + '" fill="' + L.fr + '"/>';
        break;
      case 'busch':
        for (i = 0; i < 9; i++) { a = r() * Math.PI * 2; s += '<circle cx="' + (50 + Math.cos(a) * 20 * r()).toFixed(1) + '" cy="' + (by - 24 + Math.sin(a) * 13 * r()).toFixed(1) + '" r="' + (11 + r() * 6).toFixed(1) + '" fill="' + [g, g2, g3][i % 3] + '"/>'; }
        if (L.b || L.fr) for (i = 0; i < 9; i++) { x = 50 + (r() - .5) * 44; y = by - 24 + (r() - .5) * 30; s += L.b ? '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.6" fill="' + L.b + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.3" fill="' + shade(L.b, .5) + '"/>' : '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.6" fill="' + L.fr + '"/>'; }
        break;
      case 'rosette':
        for (i = 0; i < 11; i++) { a = -80 + i * 16; s += leaf(50 + Math.sin(a * Math.PI / 180) * 14, by - 6 - Math.cos(a * Math.PI / 180) * 12, 15, 5.5, a, i % 2 ? g : g2); }
        if (L.fr) for (i = 0; i < 3; i++) s += '<circle cx="' + (38 + i * 12) + '" cy="' + (by - 3) + '" r="3.6" fill="' + L.fr + '"/>';
        break;
      case 'monstera':
        for (i = 0; i < 6; i++) {
          a = -60 + i * 24 + (r() - .5) * 10; x = 50 + Math.sin(a * Math.PI / 180) * 30; y = by - 30 - Math.cos(a * Math.PI / 180) * 26;
          s += '<path d="M50 ' + by + ' Q' + (50 + (x - 50) * .3).toFixed(1) + ' ' + (y + 8).toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="' + g3 + '" stroke-width="1.6" fill="none"/>';
          s += leaf(x, y, 15, 11, a, i % 2 ? g : g2);
          s += '<path d="M' + (x - 10).toFixed(1) + ' ' + (y - 3).toFixed(1) + ' L' + (x - 3).toFixed(1) + ' ' + y.toFixed(1) + ' M' + (x + 10).toFixed(1) + ' ' + (y - 3).toFixed(1) + ' L' + (x + 3).toFixed(1) + ' ' + y.toFixed(1) + ' M' + (x - 9).toFixed(1) + ' ' + (y + 5).toFixed(1) + ' L' + (x - 3).toFixed(1) + ' ' + (y + 2).toFixed(1) + '" stroke="' + g3 + '" stroke-width="1.4" transform="rotate(' + a.toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
        }
        break;
      case 'halme':
        for (i = 0; i < 9; i++) { x = 50 + (i - 4) * 3; var tx = 50 + (i - 4) * 9 + (r() - .5) * 6, ty = by - 45 - r() * 25; s += '<path d="M' + (x - 2) + ' ' + by + ' Q' + x + ' ' + ((by + ty) / 2).toFixed(1) + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ' Q' + (x + 1) + ' ' + ((by + ty) / 2 + 4).toFixed(1) + ' ' + (x + 2) + ' ' + by + 'Z" fill="' + (i % 2 ? g : g2) + '"/>'; }
        break;
      case 'kaktus':
        s += '<rect x="40" y="' + (by - 56) + '" width="20" height="56" rx="10" fill="' + g + '"/><path d="M45 ' + (by - 50) + 'V' + by + 'M50 ' + (by - 54) + 'V' + by + 'M55 ' + (by - 50) + 'V' + by + '" stroke="' + g3 + '" stroke-width="1"/>';
        s += '<path d="M40 ' + (by - 26) + 'H31a5 5 0 0 1-5-5V' + (by - 40) + '" stroke="' + g + '" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M60 ' + (by - 34) + 'H68a5 5 0 0 0 5-5V' + (by - 46) + '" stroke="' + g + '" stroke-width="9" stroke-linecap="round" fill="none"/>';
        if (L.b) s += '<circle cx="50" cy="' + (by - 57) + '" r="5" fill="' + L.b + '"/>';
        break;
      case 'baum':
        s += '<path d="M46 ' + by + ' L47.5 ' + (by - 38) + ' H52.5 L54 ' + by + 'Z" fill="#7a5a3c"/>';
        for (i = 0; i < 8; i++) s += '<circle cx="' + (50 + (r() - .5) * 40).toFixed(1) + '" cy="' + (by - 58 + (r() - .5) * 26).toFixed(1) + '" r="' + (14 + r() * 7).toFixed(1) + '" fill="' + [g, g2, g3][i % 3] + '"/>';
        if (L.fr || L.b) for (i = 0; i < 8; i++) s += '<circle cx="' + (50 + (r() - .5) * 46).toFixed(1) + '" cy="' + (by - 58 + (r() - .5) * 32).toFixed(1) + '" r="2.8" fill="' + (L.fr || L.b) + '"/>';
        break;
      case 'blume':
        var heads = 1 + Math.floor(r() * 2.6);
        s += leaf(42, by - 10, 12, 4, -30, g2) + leaf(58, by - 12, 12, 4, 30, g);
        for (i = 0; i < heads; i++) {
          x = 50 + (i - (heads - 1) / 2) * 16; y = by - 50 + r() * 14;
          s += '<path d="M50 ' + by + ' Q' + x + ' ' + (by - 20) + ' ' + x + ' ' + y + '" stroke="' + g3 + '" stroke-width="2" fill="none"/>';
          for (var p = 0; p < 8; p++) { a = p * 45; s += leaf(x + Math.sin(a * Math.PI / 180) * 6, y - Math.cos(a * Math.PI / 180) * 6, 5.5, 3, a, L.b || '#e07a9a'); }
          s += '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="' + (L.b && /f2b9/i.test(L.b) ? '#5a3a1c' : '#f2c94c') + '"/>';
        }
        break;
      case 'ranke':
        [-1, 1].forEach(function (d) {
          s += '<path d="M50 ' + by + ' C' + (50 + d * 30) + ' ' + (by - 6) + ' ' + (50 + d * 34) + ' ' + (by + 8) + ' ' + (50 + d * 32) + ' ' + (by + 22) + '" stroke="' + g3 + '" stroke-width="1.6" fill="none"/>';
          for (var j = 0; j < 5; j++) s += leaf(50 + d * (12 + j * 5), by - 6 + j * 6, 5.5, 4, d * 30, j % 2 ? g : g2);
        });
        for (i = 0; i < 6; i++) s += leaf(50 + (i - 2.5) * 6, by - 10 - r() * 10, 6, 4.5, (i - 2.5) * 20, i % 2 ? g : g2);
        break;
    }
    if (pot) s = s + '<path d="M31 72 H69 L65 97 H35Z" fill="#b8673f"/><rect x="29" y="70" width="42" height="7" rx="2" fill="#c97a4f"/>';
    return s;
  }
  function plantSprite(name, seed, pot, grow) {
    return '<g class="gpl-grow' + (grow ? ' on' : '') + '"><g class="gpl-sway" style="animation-delay:-' + ((seed % 3000) / 1000).toFixed(2) + 's">' + plantArt(look(name), seed, pot) + '</g></g>';
  }

  // ---------- Objekte (Garten) und Möbel (Wohnung) ----------
  var OUT = [
    ['beet', 'Beet', 2, 1.2], ['hochbeet', 'Hochbeet', 2, 1], ['baum', 'Baum', 3, 3], ['strauch', 'Strauch', 1.4, 1.4], ['hecke', 'Hecke', 4, .8],
    ['teich', 'Teich', 2.6, 1.8], ['weg', 'Weg', 1, 4], ['terrasse', 'Terrasse', 3, 2.5], ['haus', 'Gartenhaus', 2.5, 2], ['gewaechs', 'Gewächshaus', 2, 3],
    ['bank', 'Bank', 1.6, .7], ['kompost', 'Kompost', 1, 1], ['tonne', 'Regentonne', .7, .7], ['zaun', 'Zaun', 4, .25]
  ];
  var IN = [
    ['sofa', 'Sofa', 2.1, .9], ['couch', 'Couchtisch', 1, .6], ['tisch', 'Esstisch', 1.4, .9], ['stuhl', 'Stuhl', .45, .45], ['bett', 'Bett', 1.6, 2],
    ['nacht', 'Nachttisch', .45, .4], ['schrank', 'Schrank', 1.6, .6], ['regal', 'Regal', 1, .35], ['zeile', 'Küchenzeile', 2.4, .6], ['herd', 'Herd', .6, .6],
    ['spuele', 'Spüle', .8, .6], ['kuehl', 'Kühlschrank', .6, .65], ['wanne', 'Badewanne', .8, 1.7], ['dusche', 'Dusche', .9, .9], ['wc', 'WC', .4, .65],
    ['becken', 'Waschbecken', .6, .45], ['schreib', 'Schreibtisch', 1.2, .6], ['teppich', 'Teppich', 2, 1.4], ['garderobe', 'Garderobe', 1, .35]
  ];
  var DEF = {}; OUT.concat(IN).forEach(function (o) { DEF[o[0]] = o; });
  var FLAT = { teich: 1, weg: 1, terrasse: 1, teppich: 1, beet: 1, hochbeet: 1, hecke: 1, zaun: 1 };
  var SPRITE = { baum: 1, strauch: 1, bank: 1 };

  // Zeichnung eines Objekts im Feld w×h (Meter, Ursprung oben links)
  function objArt(k, w, h, seed) {
    var r = rng(seed), s = '', i, sw = .04, line = 'stroke="#6b5b4a" stroke-width="' + sw + '"';
    function R(x, y, ww, hh, f, rx, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(0, ww) + '" height="' + Math.max(0, hh) + '" rx="' + (rx || 0) + '" fill="' + f + '" ' + (extra || '') + '/>'; }
    switch (k) {
      case 'baum': {
        var cx = w / 2, cr = Math.min(w, h) * .42;
        s += '<ellipse cx="' + cx + '" cy="' + (h * .92) + '" rx="' + (cr * .8) + '" ry="' + (cr * .22) + '" fill="rgba(20,40,20,.18)"/>';
        s += '<path d="M' + (cx - w * .05) + ' ' + (h * .93) + ' L' + (cx - w * .025) + ' ' + (h * .5) + ' H' + (cx + w * .025) + ' L' + (cx + w * .05) + ' ' + (h * .93) + 'Z" fill="#7a5a3c"/>';
        s += '<g class="gpl-sway" style="animation-delay:-' + (seed % 2000 / 1000) + 's">';
        for (i = 0; i < 9; i++) s += '<circle cx="' + (cx + (r() - .5) * w * .55).toFixed(2) + '" cy="' + (h * .38 + (r() - .5) * h * .34).toFixed(2) + '" r="' + (cr * (.42 + r() * .2)).toFixed(2) + '" fill="' + ['#3f7a35', '#4f8f3f', '#2f6a2c'][i % 3] + '"/>';
        return s + '</g>';
      }
      case 'strauch': {
        s += '<ellipse cx="' + w / 2 + '" cy="' + h * .9 + '" rx="' + w * .4 + '" ry="' + h * .1 + '" fill="rgba(20,40,20,.18)"/><g class="gpl-sway">';
        for (i = 0; i < 7; i++) s += '<circle cx="' + (w / 2 + (r() - .5) * w * .5).toFixed(2) + '" cy="' + (h * .55 + (r() - .5) * h * .4).toFixed(2) + '" r="' + (w * (.2 + r() * .08)).toFixed(2) + '" fill="' + ['#3f7a35', '#55923f', '#2f6a2c'][i % 3] + '"/>';
        return s + '</g>';
      }
      case 'hecke': for (i = 0; i < Math.max(2, Math.round(w / .5)); i++) s += '<circle cx="' + ((i + .5) * w / Math.max(2, Math.round(w / .5))).toFixed(2) + '" cy="' + h / 2 + '" r="' + (h * .55) + '" fill="' + ['#2f6a2c', '#3f7a35'][i % 2] + '"/>'; return s;
      case 'teich': return '<ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + w / 2 + '" ry="' + h / 2 + '" fill="#9b8f78"/><ellipse cx="' + w / 2 + '" cy="' + h / 2 + '" rx="' + (w / 2 - .12) + '" ry="' + (h / 2 - .12) + '" fill="#4f8fa8"/>' +
        '<ellipse class="gpl-ripple" cx="' + w * .4 + '" cy="' + h * .45 + '" rx="' + w * .12 + '" ry="' + h * .08 + '" fill="none" stroke="rgba(255,255,255,.6)" stroke-width=".04"/><ellipse cx="' + w * .66 + '" cy="' + h * .6 + '" rx="' + w * .08 + '" ry="' + h * .06 + '" fill="#5d9a4a"/>';
      case 'weg': { s += R(0, 0, w, h, '#d9cfb8', .1); var n = Math.max(2, Math.round(Math.max(w, h) / .7)); for (i = 0; i < n; i++) { var vert = h >= w; s += '<ellipse cx="' + (vert ? w / 2 + (i % 2 ? .1 : -.1) : (i + .5) * w / n) + '" cy="' + (vert ? (i + .5) * h / n : h / 2) + '" rx="' + (Math.min(w, h) * .32) + '" ry="' + (Math.min(w, h) * .24) + '" fill="#b9ad95"/>'; } return s; }
      case 'terrasse': s += R(0, 0, w, h, '#b88a5e', .05); for (i = .25; i < h; i += .25) s += '<path d="M0 ' + i + 'H' + w + '" stroke="#9c7248" stroke-width=".03"/>'; return s;
      case 'haus': return R(-.1, -.1, w + .2, h + .2, '#5a4636', .08) + R(0, 0, w / 2, h, '#8a6a52') + R(w / 2, 0, w / 2, h, '#7a5c46') + '<path d="M' + w / 2 + ' 0V' + h + '" stroke="#4a3a2c" stroke-width=".06"/>';
      case 'gewaechs': s += R(0, 0, w, h, 'rgba(190,225,215,.55)', .05, 'stroke="#e8efe9" stroke-width=".08"'); for (i = .5; i < h; i += .5) s += '<path d="M0 ' + i + 'H' + w + '" stroke="#e8efe9" stroke-width=".03"/>'; return s + '<path d="M' + w / 2 + ' 0V' + h + '" stroke="#e8efe9" stroke-width=".05"/>';
      case 'bank': return '<ellipse cx="' + w / 2 + '" cy="' + h * .95 + '" rx="' + w * .45 + '" ry="' + h * .1 + '" fill="rgba(20,40,20,.18)"/>' + R(w * .05, h * .1, w * .9, h * .25, '#8a6646', .04) + R(w * .05, h * .45, w * .9, h * .25, '#9c7450', .04) + R(w * .1, h * .7, w * .06, h * .25, '#5a4636') + R(w * .84, h * .7, w * .06, h * .25, '#5a4636');
      case 'kompost': s += R(0, 0, w, h, '#7a5a3c', .04); for (i = 1; i < 4; i++) s += '<path d="M0 ' + h * i / 4 + 'H' + w + '" stroke="#5a4030" stroke-width=".04"/>'; return s + R(w * .15, h * .15, w * .7, h * .7, '#4a3a28', .05);
      case 'tonne': return '<circle cx="' + w / 2 + '" cy="' + h / 2 + '" r="' + Math.min(w, h) / 2 + '" fill="#3a6a5a"/><circle cx="' + w / 2 + '" cy="' + h / 2 + '" r="' + Math.min(w, h) * .38 + '" fill="#4f8fa8"/>';
      case 'zaun': s += '<path d="M0 ' + h / 2 + 'H' + w + '" stroke="#8a6a4a" stroke-width="' + h * .35 + '"/>'; for (i = 0; i <= w; i += .5) s += '<rect x="' + (i - .06) + '" y="0" width=".12" height="' + h + '" fill="#6b4f36"/>'; return s;
      // Möbel (von oben)
      case 'sofa': return R(0, 0, w, h, '#8fa39a', .12) + R(.05, .05, w - .1, h * .3, '#7a8f86', .08) + R(.05, h * .3, w * .14, h * .65, '#7a8f86', .06) + R(w * .86 - .05, h * .3, w * .14, h * .65, '#7a8f86', .06) + R(w * .16, h * .38, w * .33, h * .55, '#a3b5ad', .05) + R(w * .51, h * .38, w * .33, h * .55, '#a3b5ad', .05);
      case 'couch': return R(0, 0, w, h, '#b48e6a', .06) + R(.06, .06, w - .12, h - .12, '#c29d78', .04);
      case 'tisch': return R(0, 0, w, h, '#c29d78', .08, line);
      case 'stuhl': return R(0, 0, w, h, '#a8865f', .08) + R(0, 0, w, h * .22, '#8a6a4a', .06);
      case 'bett': return R(0, 0, w, h, '#efeae0', .08, line) + R(w * .08, h * .05, w * .38, h * .16, '#fff', .06, line) + R(w * .54, h * .05, w * .38, h * .16, '#fff', .06, line) + R(0, h * .3, w, h * .7, '#9fb4c7', .06) + '<path d="M0 ' + h * .38 + 'H' + w + '" stroke="#86a0b6" stroke-width=".05"/>';
      case 'nacht': return R(0, 0, w, h, '#b48e6a', .04) + '<circle cx="' + w / 2 + '" cy="' + h / 2 + '" r="' + w * .2 + '" fill="#f2d79b"/>';
      case 'schrank': return R(0, 0, w, h, '#cdbca4', .03, line) + '<path d="M' + w / 2 + ' 0V' + h + '" ' + line + '/>';
      case 'regal': s += R(0, 0, w, h, '#b48e6a', .02); for (i = 0; i < 5; i++) s += R(.05 + i * (w - .1) / 5, .05, (w - .1) / 5 - .03, h - .1, ['#7a8f86', '#c9a46a', '#8a6a52', '#9fb4c7', '#c97a4f'][(seed + i) % 5]); return s;
      case 'zeile': s += R(0, 0, w, h, '#e6e1d6', .03, line); for (i = .6; i < w; i += .6) s += '<path d="M' + i + ' 0V' + h + '" ' + line + '/>'; return s;
      case 'herd': return R(0, 0, w, h, '#3a3f3c', .03) + [[.28, .3], [.72, .3], [.28, .7], [.72, .7]].map(function (p) { return '<circle cx="' + w * p[0] + '" cy="' + h * p[1] + '" r="' + w * .15 + '" fill="none" stroke="#8a8f8c" stroke-width=".03"/>'; }).join('');
      case 'spuele': return R(0, 0, w, h, '#d5d9d8', .03, line) + R(w * .12, h * .15, w * .76, h * .7, '#b9c1c0', .08) + '<circle cx="' + w / 2 + '" cy="' + h * .5 + '" r=".04" fill="#7a8280"/>';
      case 'kuehl': return R(0, 0, w, h, '#f2f4f3', .04, line) + '<path d="M0 ' + h * .2 + 'H' + w + '" ' + line + '/>';
      case 'wanne': return R(0, 0, w, h, '#f6f8f8', .15, line) + R(w * .1, h * .06, w * .8, h * .88, '#cfe3ea', .3);
      case 'dusche': s += R(0, 0, w, h, '#e3edf0', .03, line); for (i = .15; i < w + h; i += .15) s += '<path d="M' + Math.max(0, i - h) + ' ' + Math.min(h, i) + 'L' + Math.min(w, i) + ' ' + Math.max(0, i - w) + '" stroke="#c4d5db" stroke-width=".02"/>'; return s;
      case 'wc': return R(0, 0, w, h * .28, '#f6f8f8', .04, line) + '<ellipse cx="' + w / 2 + '" cy="' + h * .63 + '" rx="' + w * .45 + '" ry="' + h * .35 + '" fill="#f6f8f8" ' + line + '/>';
      case 'becken': return R(0, 0, w, h, '#f6f8f8', .05, line) + '<ellipse cx="' + w / 2 + '" cy="' + h * .55 + '" rx="' + w * .35 + '" ry="' + h * .3 + '" fill="#d5e4ea"/>';
      case 'schreib': return R(0, 0, w, h, '#c29d78', .03, line) + R(w * .3, h * .12, w * .4, h * .1, '#3a3f3c', .02);
      case 'teppich': return R(0, 0, w, h, '#d9c8b4', .04) + R(.1, .1, w - .2, h - .2, 'none', .03, 'stroke="#b49c80" stroke-width=".04"');
      case 'garderobe': s += R(0, 0, w, h, '#b48e6a', .03); for (i = .15; i < w; i += .25) s += '<circle cx="' + i + '" cy="' + h / 2 + '" r=".05" fill="#5a4636"/>'; return s;
    }
    return R(0, 0, w, h, '#ccc');
  }

  // Beet und Raum
  var FLOOR = { kueche: '#e8e4dc', bad: '#dfe9ec', wohn: '#d8c3a5', schlaf: '#d8c3a5', buero: '#d8c3a5', kinder: '#d8c3a5', ess: '#d8c3a5', flur: '#e2ddd3', '': '#e4dccd' };
  function roomKind(name) {
    var n = lookKey(String(name).replace(RM, ''));
    if (/küche|kueche|kochn/.test(n)) return 'kueche'; if (/bad|wc|toilette|dusch/.test(n)) return 'bad'; if (/wohn|stube|lounge/.test(n)) return 'wohn';
    if (/schlaf/.test(n)) return 'schlaf'; if (/büro|buero|arbeits|office/.test(n)) return 'buero'; if (/kind|jugend/.test(n)) return 'kinder';
    if (/ess/.test(n)) return 'ess'; if (/flur|diele|gang|eingang|vorraum/.test(n)) return 'flur'; return '';
  }

  // ---------- Hilfen für Beete/Räume ----------
  function bedsList() { return window.beds || []; }
  function plants() { return window.gp || []; }
  function pid(p) { return String(p.at || p.name); }
  function findPlant(id) { var L = plants(); for (var i = 0; i < L.length; i++) if (pid(L[i]) === id) return L[i]; return null; }
  function areas(sc) { return M[sc].items.filter(function (i) { return i.t === 'bed' || i.t === 'room'; }); }
  function inside(a, x, y) { return x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h; }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function freeSpot(sc, w, h, kinds) {
    var D = M[sc], L = D.items.filter(function (i) { return !kinds || kinds[i.t]; });
    for (var y = sc === 'out' ? 1 : .5; y + h <= D.H - .3; y += .5) for (var x = .5; x + w <= D.W - .3; x += .5) {
      var c = { x: x, y: y, w: w, h: h }; if (!L.some(function (i) { return overlap(c, { x: i.x - .3, y: i.y - .3, w: i.w + .6, h: i.h + .6 }); })) return c;
    }
    return { x: (D.W - w) / 2, y: (D.H - h) / 2, w: w, h: h };
  }
  // Beete/Räume ohne Platz bekommen automatisch einen, Pflanzen darin ebenso.
  function syncAreas() {
    var changed = false;
    ['out', 'in'].forEach(function (sc) {
      var D = M[sc], want = bedsList().filter(function (b) { return sc === 'in' ? isRoom(b) : !isRoom(b); });
      D.items = D.items.filter(function (i) { if ((i.t === 'bed' || i.t === 'room') && want.indexOf(i.name) < 0) { changed = true; return false; } return true; });
      want.forEach(function (b) {
        if (D.items.some(function (i) { return (i.t === 'bed' || i.t === 'room') && i.name === b; })) return;
        var big = sc === 'in', spot = freeSpot(sc, big ? 3.5 : 2.4, big ? 3 : 1.4, { bed: 1, room: 1, obj: 1 });
        var it = { id: uid(), t: sc === 'in' ? 'room' : 'bed', name: b, x: spot.x, y: spot.y, w: spot.w, h: spot.h };
        D.items.push(it); if (sc === 'in') furnish(it); changed = true;
      });
      // Pflanzen
      D.items = D.items.filter(function (i) { if (i.t === 'pl' && !findPlant(i.pid)) { changed = true; return false; } return true; });
      plants().forEach(function (p) {
        var id = pid(p); if (M.out.items.some(function (i) { return i.pid === id; }) || M.in.items.some(function (i) { return i.pid === id; })) return;
        var a = areas(sc).filter(function (x) { return x.name === (p.bed || ''); })[0]; if (!a) return;
        var mates = plants().filter(function (q) { return (q.bed || '') === a.name; }), n = mates.indexOf(p), s = plSize(p.name, sc);
        var cx = a.x + (n + .5) * a.w / mates.length, base = a.y + a.h * (sc === 'in' ? .5 : .78) + (n % 2 ? .12 : 0);
        D.items.push({ id: uid(), t: 'pl', pid: id, x: cx - s / 2, y: clamp(base - s, 0, D.H - s), w: s, h: s }); changed = true;
      });
    });
    if (changed) save();
  }
  function plSize(name, sc) { var h = look(name).h || .6, ppm = ((box && box.clientWidth) || 360) / M[sc].W, mn = 58 / ppm; return sc === 'in' ? clamp(h * .8, mn, Math.max(mn, 1.6)) : clamp(h * .8, mn, Math.max(mn, 3)); }
  function furnish(room) {
    var k = roomKind(room.name), x = room.x, y = room.y, w = room.w, h = room.h, m = .12, add = [], I = M.in.items;
    function put(kind, px, py, pw, ph, rot) { var d = DEF[kind]; pw = pw || d[2]; ph = ph || d[3]; if (px < x || py < y || px + pw > x + w + .01 || py + ph > y + h + .01) return; add.push({ id: uid(), t: 'furn', k: kind, x: px, y: py, w: pw, h: ph, r: rot || 0 }); }
    if (k === 'kueche') {
      var cw = Math.min(w - 2 * m - .65, 3); put('zeile', x + m, y + m, cw, .6); put('herd', x + m + .6, y + m); put('spuele', x + m + Math.min(1.4, cw - .8), y + m); put('kuehl', x + w - m - .6, y + m);
      if (w >= 2.4 && h >= 2.8) { var tx = x + w / 2 - .6, ty = y + h / 2 + .1; put('tisch', tx, ty, 1.2, .8); put('stuhl', tx + .15, ty - .5); put('stuhl', tx + .6, ty - .5); put('stuhl', tx + .15, ty + .85); put('stuhl', tx + .6, ty + .85); }
    } else if (k === 'bad') { put('wanne', x + m, y + m, .75, Math.min(1.7, h - 2 * m)); put('becken', x + w - m - .6, y + m); put('wc', x + w - m - .45, y + h - m - .65); if (w >= 2.6) put('dusche', x + w / 2 - .2, y + h - m - .9); }
    else if (k === 'wohn') { var sw = Math.min(2.1, w - 2 * m); put('teppich', x + w / 2 - Math.min(2, w - 1) / 2, y + h - m - 2.2, Math.min(2, w - 1), 1.3); put('sofa', x + w / 2 - sw / 2, y + h - m - .9, sw, .9); put('couch', x + w / 2 - .5, y + h - m - 1.7); put('regal', x + w / 2 - .6, y + m, 1.2, .35); }
    else if (k === 'schlaf') { var bw = Math.min(1.6, w - 1.2); put('bett', x + w / 2 - bw / 2, y + m, bw, 2); put('nacht', x + w / 2 - bw / 2 - .5, y + m); put('nacht', x + w / 2 + bw / 2 + .05, y + m); put('schrank', x + w / 2 - .8, y + h - m - .6); }
    else if (k === 'buero') { put('schreib', x + w / 2 - .6, y + m); put('stuhl', x + w / 2 - .22, y + m + .7); put('regal', x + m, y + h - m - .35, Math.min(1.2, w - 2 * m), .35); }
    else if (k === 'kinder') { put('bett', x + m, y + m, .9, 1.9); put('schreib', x + w - m - 1.2, y + h - m - .6); put('teppich', x + w / 2 - .6, y + h / 2 - .4, 1.2, .8); }
    else if (k === 'ess') { var tx2 = x + w / 2 - .7, ty2 = y + h / 2 - .45; put('tisch', tx2, ty2); [[.15, -.55], [.8, -.55], [.15, 1], [.8, 1]].forEach(function (c) { put('stuhl', tx2 + c[0], ty2 + c[1]); }); }
    else if (k === 'flur') { put('garderobe', x + m, y + m, Math.min(1, w - 2 * m), .35); }
    add.forEach(function (a) { I.push(a); });
    return add.length;
  }

  // ---------- Ansicht ----------
  var FS = .4, SC = 'out', SEL = null, MODE = 'sel', PEND = null, svg, box, bar, tray, hint, wrapOut;
  var VIEW = localStorage.getItem('gview') || 'liste';

  function itemSVG(it, sc, grow) {
    var w = it.w, h = it.h, inner = '', lab = '';
    if (it.t === 'bed') {
      var hoch = !!it.hoch, b = hoch ? .16 : .1;
      inner = '<rect x="0" y="0" width="' + w + '" height="' + h + '" rx=".12" fill="' + (hoch ? '#7a5a3c' : '#8a6a4a') + '"/><rect x="' + b + '" y="' + b + '" width="' + (w - 2 * b) + '" height="' + (h - 2 * b) + '" rx=".06" fill="url(#ghSoil)"/>';
      lab = it.name;
    } else if (it.t === 'room') {
      var k = roomKind(it.name);
      inner = '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="' + (FLOOR[k] || FLOOR['']) + '"/>' + (k === 'kueche' || k === 'bad' ? '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="url(#ghTile)"/>' : '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="url(#ghWood)"/>') +
        '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="none" stroke="#2b2f2c" stroke-width=".14"/>';
      lab = String(it.name).replace(RM, '');
    } else if (it.t === 'pl') {
      var p = findPlant(it.pid); if (!p) return '';
      return '<g data-id="' + it.id + '" class="gpl-it' + (SEL === it.id ? ' sel' : '') + '" transform="translate(' + it.x + ' ' + it.y + ')">' +
        '<ellipse cx="' + w / 2 + '" cy="' + (h * .97) + '" rx="' + w * .3 + '" ry="' + w * .07 + '" fill="rgba(20,40,20,.2)"/>' +
        '<svg x="0" y="0" width="' + w + '" height="' + h + '" viewBox="0 0 100 100" overflow="visible">' + plantSprite(p.name, hash(it.id), sc === 'in', grow) + '</svg>' +
        (SEL === it.id ? selBox(w, h, true) : '') + '</g>';
    } else {
      var rot = it.r || 0, dw = rot % 180 ? h : w, dh = rot % 180 ? w : h;
      inner = '<g transform="translate(' + w / 2 + ' ' + h / 2 + ') rotate(' + rot + ') translate(' + (-dw / 2) + ' ' + (-dh / 2) + ')">' + objArt(it.k, dw, dh, hash(it.id)) + '</g>';
      if (!SPRITE[it.k]) inner = '<rect x="0" y="0" width="' + w + '" height="' + h + '" fill="transparent"/>' + inner;
    }
    var fs = FS;
    if (lab) { var ly = it.t === 'bed' && it.y > fs + .4 ? -(fs + .3) : .12, lt = lab.length > 18 ? lab.slice(0, 17) + '…' : lab; inner += '<g class="gpl-lab"><rect x="0" y="' + ly + '" width="' + (lt.length * fs * .56 + .36) + '" height="' + (fs + .2) + '" rx="' + (fs / 2 + .1) + '" fill="rgba(255,255,255,.92)"/><text x=".18" y="' + (ly + fs * .88 + .08) + '" font-size="' + fs + '">' + esc(lt) + '</text></g>'; }
    return '<g data-id="' + it.id + '" class="gpl-it' + (SEL === it.id ? ' sel' : '') + '" transform="translate(' + it.x + ' ' + it.y + ')">' + inner + (SEL === it.id ? selBox(w, h) : '') + '</g>';
  }
  function selBox(w, h, sq) { return '<rect class="gpl-selbox" x="-.06" y="-.06" width="' + (w + .12) + '" height="' + (h + .12) + '" rx=".1"/><circle class="gpl-handle" data-h="1" cx="' + w + '" cy="' + h + '" r=".28"/>'; }

  function defs() {
    return '<defs>' +
      '<pattern id="ghGrass" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#8fbf6e"/><path d="M.1 .3l.03-.1M.5 .7l.03-.12M.8 .2l-.03-.1M.3 .9l.02-.1M.65 .45l.03-.1" stroke="#7aae5c" stroke-width=".03"/></pattern>' +
      '<pattern id="ghSoil" width=".5" height=".5" patternUnits="userSpaceOnUse"><rect width=".5" height=".5" fill="#6b4a32"/><circle cx=".1" cy=".15" r=".03" fill="#5a3d28"/><circle cx=".35" cy=".3" r=".035" fill="#7d5a3e"/><circle cx=".2" cy=".42" r=".025" fill="#5a3d28"/></pattern>' +
      '<pattern id="ghTile" width=".4" height=".4" patternUnits="userSpaceOnUse"><path d="M.4 0V.4H0" fill="none" stroke="rgba(0,0,0,.08)" stroke-width=".02"/></pattern>' +
      '<pattern id="ghWood" width="1.2" height=".2" patternUnits="userSpaceOnUse"><path d="M0 .2H1.2M.6 0V.2" stroke="rgba(90,60,30,.15)" stroke-width=".02"/></pattern>' +
      '</defs>';
  }
  function draw(growId) {
    if (!svg) return;
    var D = M[SC], s = defs(); FS = clamp(14 / ((box.clientWidth || 360) / (D.W / zk())), .3 / zk(), .9);
    s += SC === 'out' ? '<rect x="0" y="0" width="' + D.W + '" height="' + D.H + '" fill="url(#ghGrass)"/>' + stripes(D) : '<rect x="0" y="0" width="' + D.W + '" height="' + D.H + '" fill="#f1efe9"/>' + grid(D);
    var L = D.items.slice(), order = function (i) { return i.t === 'room' ? 0 : i.t === 'bed' || (i.t === 'obj' && FLAT[i.k]) || (i.t === 'furn' && i.k === 'teppich') ? 1 : i.t === 'furn' ? 2 : 3; };
    L.sort(function (a, b) { return order(a) - order(b) || (order(a) === 3 ? (a.y + a.h) - (b.y + b.h) : 0); });
    var walls = SC === 'in' ? D.walls.map(function (w, i) { return '<line data-wall="' + i + '" class="gpl-wall' + (SEL === 'w' + i ? ' sel' : '') + '" x1="' + w[0] + '" y1="' + w[1] + '" x2="' + w[2] + '" y2="' + w[3] + '"/>'; }).join('') : '';
    L.forEach(function (it) { if (order(it) === 3 && walls) { s += walls; walls = ''; } s += itemSVG(it, SC, it.id === growId); });
    s += walls + '<g id="gplDraft"></g>';
    if (SC === 'out') s += '<g class="gpl-fly" pointer-events="none"><path d="M0 0c-.12-.16-.3-.1-.24.06.05.1.2.06.24-.06zM0 0c.12-.16.3-.1.24.06-.05.1-.2.06-.24-.06z" fill="#f2c94c"/></g>';
    setVB();
    svg.innerHTML = s;
    drawTray(); drawBar();
  }
  function stripes(D) { var s = ''; for (var i = 0; i < D.W; i += 2) s += '<rect x="' + i + '" y="0" width="1" height="' + D.H + '" fill="rgba(255,255,255,.07)"/>'; return s; }
  function grid(D) { var s = ''; for (var x = 1; x < D.W; x++) s += '<path d="M' + x + ' 0V' + D.H + '" stroke="rgba(0,0,0,.05)" stroke-width=".02"/>'; for (var y = 1; y < D.H; y++) s += '<path d="M0 ' + y + 'H' + D.W + '" stroke="rgba(0,0,0,.05)" stroke-width=".02"/>'; return s; }


  // ---------- Zoomen und Verschieben ----------
  var Z = { out: { k: 1, cx: 0, cy: 0 }, in: { k: 1, cx: 0, cy: 0 } }, PTR = {}, PINCH = null, PAN = null, LOCK = false, zoomUI = null, zT = 0;
  function zk() { return Z[SC].k; }
  function vbOf() {
    var D = M[SC], z = Z[SC], w = D.W / z.k, h = D.H / z.k;
    var x = clamp(z.cx - w / 2, 0, D.W - w), y = clamp(z.cy - h / 2, 0, D.H - h);
    z.cx = x + w / 2; z.cy = y + h / 2; return { x: x, y: y, w: w, h: h };
  }
  function setVB() {
    var v = vbOf(); svg.setAttribute('viewBox', v.x + ' ' + v.y + ' ' + v.w + ' ' + v.h);
    if (zoomUI) { var zz = zk() > 1.001; zoomUI.mi.classList.toggle('hide', !zz); zoomUI.re.classList.toggle('hide', !zz); zoomUI.pl.disabled = zk() >= 4.99; }
  }
  function redrawSoon() { clearTimeout(zT); zT = setTimeout(function () { if (!drag && !PINCH) draw(); }, 140); }
  // Punkt unter dem Finger bleibt beim Zoomen an Ort und Stelle
  function zoomTo(k, clientX, clientY, wx, wy) {
    var z = Z[SC], D = M[SC], r = svg.getBoundingClientRect(); k = clamp(k, 1, 5);
    var w = D.W / k, h = D.H / k, fx = (clientX - r.left) / (r.width || 1), fy = (clientY - r.top) / (r.height || 1);
    z.k = k; z.cx = wx - fx * w + w / 2; z.cy = wy - fy * h + h / 2; setVB();
  }
  function worldAt(clientX, clientY) { var v = vbOf(), r = svg.getBoundingClientRect(); return { x: v.x + (clientX - r.left) / (r.width || 1) * v.w, y: v.y + (clientY - r.top) / (r.height || 1) * v.h }; }
  function zoomStep(f) {
    var r = svg.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, c = worldAt(cx, cy);
    zoomTo(zk() * f, cx, cy, c.x, c.y); draw();
  }
  function zoomReset() { var z = Z[SC]; z.k = 1; z.cx = M[SC].W / 2; z.cy = M[SC].H / 2; draw(); }
  function touchPair() { var k = Object.keys(PTR); return k.length >= 2 ? [PTR[k[0]], PTR[k[1]]] : null; }
  function startPinch() {
    var a = touchPair(); if (!a) return;
    if (drag) {
      if (drag.mv && drag.moved) { drag.mv.x = drag.ox; drag.mv.y = drag.oy; drag.kids.forEach(function (k) { k[0].x = drag.ox + k[1]; k[0].y = drag.oy + k[2]; }); }
      var G = $('gplDraft'); if (G) G.innerHTML = ''; drag = null; draw();
    }
    PAN = null; LOCK = true;
    var mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2, w = worldAt(mx, my);
    PINCH = { d0: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, k0: zk(), wx: w.x, wy: w.y };
  }
  function movePinch() {
    var a = touchPair(); if (!a || !PINCH) return;
    var d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), mx = (a[0].x + a[1].x) / 2, my = (a[0].y + a[1].y) / 2;
    zoomTo(PINCH.k0 * d / PINCH.d0, mx, my, PINCH.wx, PINCH.wy);
  }
  function movePan(e) {
    var z = Z[SC], D = M[SC], w = D.W / z.k, h = D.H / z.k;
    z.cx = PAN.cx - (e.clientX - PAN.sx) / PAN.rw * w; z.cy = PAN.cy - (e.clientY - PAN.sy) / PAN.rh * h; setVB();
  }
  function pDown(e) {
    if (e.pointerType === 'mouse' && e.button > 0) return;
    if (e.pointerType === 'mouse') PTR = {};
    PTR[e.pointerId] = { x: e.clientX, y: e.clientY };
    var cnt = Object.keys(PTR).length;
    if (cnt >= 2) { startPinch(); return; }
    LOCK = false; PINCH = null; PAN = null; onDown(e);
  }
  function pMove(e) {
    if (PTR[e.pointerId]) { PTR[e.pointerId].x = e.clientX; PTR[e.pointerId].y = e.clientY; }
    if (PINCH) { movePinch(); return; }
    if (LOCK) return;
    if (PAN) { movePan(e); return; }
    onMove(e);
  }
  function pUp(e) {
    delete PTR[e.pointerId];
    var n = Object.keys(PTR).length;
    if (PINCH) { if (n < 2) { PINCH = null; draw(); } }
    else if (PAN) { PAN = null; draw(); }
    else if (!LOCK) onUp(e);
    if (!n) LOCK = false;
  }
  function onWheel(e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    var w = worldAt(e.clientX, e.clientY); zoomTo(zk() * Math.exp(-e.deltaY * .01), e.clientX, e.clientY, w.x, w.y); redrawSoon();
  }
  function zoomButtons() {
    var all = el('div', null, 'gpl-zoom'), pl = el('button', null, 'gpl-zb'), mi = el('button', null, 'gpl-zb'), re = el('button', 'Alles zeigen', 'gpl-zall');
    pl.type = mi.type = re.type = 'button';
    pl.setAttribute('aria-label', 'Vergrößern'); mi.setAttribute('aria-label', 'Verkleinern');
    pl.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'; mi.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';
    pl.onclick = function () { zoomStep(1.6); }; mi.onclick = function () { zoomStep(1 / 1.6); }; re.onclick = zoomReset;
    all.append(re, mi, pl); zoomUI = { all: all, pl: pl, mi: mi, re: re };
    return [all];
  }

  // ---------- Bedienung ----------
  function pt(e) { var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; var q = p.matrixTransform(svg.getScreenCTM().inverse()); return { x: q.x, y: q.y }; }
  function byId(id) { var L = M[SC].items; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function distSeg(p, w) { var x1 = w[0], y1 = w[1], x2 = w[2], y2 = w[3], dx = x2 - x1, dy = y2 - y1, t = clamp(((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p.x - x1 - t * dx, p.y - y1 - t * dy); }
  var drag = null;
  function onDown(e) {
    if (e.button > 0) return;
    var p = pt(e), D = M[SC];
    if (MODE === 'place' && PEND) { e.preventDefault(); placePending(p); return; }
    if (MODE === 'wall' || MODE === 'room' || MODE === 'bed') { e.preventDefault(); drag = { draw: MODE, x0: snap(p.x, .5), y0: snap(p.y, .5) }; svg.setPointerCapture(e.pointerId); return; }
    var t = e.target, g = t.closest && t.closest('[data-id]');
    if (t.getAttribute && t.getAttribute('data-h') && SEL) { var it0 = byId(SEL); if (it0) { e.preventDefault(); drag = { rs: it0, x0: p.x, y0: p.y, w0: it0.w, h0: it0.h }; svg.setPointerCapture(e.pointerId); return; } }
    if (g) {
      var it = byId(g.getAttribute('data-id')); if (!it) return; e.preventDefault();
      if (SEL !== it.id) { SEL = it.id; draw(); g = svg.querySelector('[data-id="' + it.id + '"]'); }
      var kids = (it.t === 'bed' || it.t === 'room') ? D.items.filter(function (o) { return o !== it && (o.t === 'pl' || o.t === 'furn') && inside(it, o.x + o.w / 2, o.y + o.h * (o.t === 'pl' ? 1 : .5)); }) : [];
      drag = { mv: it, el: g, ox: it.x, oy: it.y, dx: p.x - it.x, dy: p.y - it.y, kids: kids.map(function (k) { return [k, k.x - it.x, k.y - it.y]; }), moved: false };
      svg.setPointerCapture(e.pointerId); return;
    }
    if (SC === 'in') { for (var i = 0; i < D.walls.length; i++) if (distSeg(p, D.walls[i]) < .3) { SEL = 'w' + i; draw(); return; } }
    if (MODE === 'sel' && zk() > 1) { var r0 = svg.getBoundingClientRect(), z0 = Z[SC]; PAN = { sx: e.clientX, sy: e.clientY, cx: z0.cx, cy: z0.cy, rw: r0.width || 1, rh: r0.height || 1 }; svg.setPointerCapture(e.pointerId); }
    if (SEL) { SEL = null; draw(); }
  }
  function onMove(e) {
    if (!drag) return; var p = pt(e), D = M[SC];
    if (drag.draw) {
      var x1 = snap(p.x, .5), y1 = snap(p.y, .5), G = $('gplDraft'); if (!G) return;
      if (drag.draw === 'wall') { if (Math.abs(x1 - drag.x0) > Math.abs(y1 - drag.y0)) y1 = drag.y0; else x1 = drag.x0; drag.x1 = x1; drag.y1 = y1; G.innerHTML = '<line class="gpl-wall draft" x1="' + drag.x0 + '" y1="' + drag.y0 + '" x2="' + x1 + '" y2="' + y1 + '"/>'; }
      else { drag.x1 = x1; drag.y1 = y1; G.innerHTML = '<rect class="gpl-draft" x="' + Math.min(drag.x0, x1) + '" y="' + Math.min(drag.y0, y1) + '" width="' + Math.abs(x1 - drag.x0) + '" height="' + Math.abs(y1 - drag.y0) + '"/>'; }
      return;
    }
    if (drag.rs) {
      var it = drag.rs, sq = it.t === 'pl', nw = clamp(snap(drag.w0 + p.x - drag.x0), .3, D.W - it.x), nh = sq ? nw : clamp(snap(drag.h0 + p.y - drag.y0), .2, D.H - it.y);
      if (sq) { var cx = it.x + it.w / 2, by = it.y + it.h; nw = clamp(drag.w0 + (p.x - drag.x0), .4, 4); it.x = cx - nw / 2; it.y = by - nw; it.w = it.h = nw; } else { it.w = nw; it.h = nh; }
      drag.moved = true; redrawOne(it); return;
    }
    if (drag.mv) {
      var m = drag.mv; m.x = clamp(snap(p.x - drag.dx), -m.w / 2, D.W - m.w / 2); m.y = clamp(snap(p.y - drag.dy), -m.h / 2, D.H - m.h / 2);
      drag.el.setAttribute('transform', 'translate(' + m.x + ' ' + m.y + ')');
      drag.kids.forEach(function (k) { k[0].x = m.x + k[1]; k[0].y = m.y + k[2]; var ke = svg.querySelector('[data-id="' + k[0].id + '"]'); if (ke) ke.setAttribute('transform', 'translate(' + k[0].x + ' ' + k[0].y + ')'); });
      drag.moved = true;
    }
  }
  function redrawOne(it) { var g = svg.querySelector('[data-id="' + it.id + '"]'); if (!g) return; var t = document.createElementNS(NS, 'g'); t.innerHTML = itemSVG(it, SC); g.replaceWith(t.firstChild); }
  function onUp() {
    if (!drag) return; var d = drag; drag = null;
    if (d.draw) {
      var G = $('gplDraft'); if (G) G.innerHTML = ''; if (d.x1 == null) return;
      if (d.draw === 'wall') { if (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) >= .5) { M.in.walls.push([d.x0, d.y0, d.x1, d.y1]); save(); draw(); } return; }
      var r = { x: Math.min(d.x0, d.x1), y: Math.min(d.y0, d.y1), w: Math.abs(d.x1 - d.x0), h: Math.abs(d.y1 - d.y0) };
      if (r.w < 1 || r.h < 1) { toast('Bitte etwas größer ziehen.'); return; }
      askName(d.draw === 'room' ? 'Wie heißt der Raum?' : 'Wie heißt das Beet?', d.draw === 'room' ? ['Küche', 'Wohnzimmer', 'Schlafzimmer', 'Bad', 'Büro', 'Kinderzimmer', 'Esszimmer', 'Flur'] : ['Hochbeet', 'Gemüsebeet', 'Kräuterbeet', 'Blumenbeet', 'Vorgarten'], function (n) { addArea(d.draw, n, r); });
      setMode('sel'); return;
    }
    if (d.mv && d.mv.t === 'pl' && d.moved) assignPlant(d.mv);
    if (d.moved) { save(); draw(); }
  }
  function uniqueName(n) { var b = bedsList(), x = n, i = 2; while (b.indexOf(x) > -1) x = n + ' ' + (i++); return x; }
  function addArea(kind, n, r, hoch) {
    n = n.trim().replace(RM, ''); if (!n) return;
    var name = uniqueName(kind === 'room' ? '🏠 ' + n.charAt(0).toUpperCase() + n.slice(1) : n.charAt(0).toUpperCase() + n.slice(1));
    bedsList().push(name); persistApp();
    var it = { id: uid(), t: kind === 'room' ? 'room' : 'bed', name: name, x: r.x, y: r.y, w: r.w, h: r.h, hoch: hoch ? 1 : 0 };
    M[SC].items.push(it); var f = kind === 'room' ? furnish(it) : 0; SEL = it.id; save(); draw();
    if (window.render) window.render();
    toast(kind === 'room' ? (f ? String(name).replace(RM, '') + ' ist eingerichtet. Möbel lassen sich verschieben.' : 'Raum angelegt') : 'Beet angelegt');
  }
  function assignPlant(it) {
    var p = findPlant(it.pid); if (!p) return;
    var a = areas(SC).filter(function (x) { return inside(x, it.x + it.w / 2, it.y + it.h * .95); })[0];
    var nb = a ? a.name : (SC === 'in' ? p.bed : '');
    if ((p.bed || '') !== (nb || '')) { p.bed = nb || ''; persistApp(); if (window.render) window.render(); toast(a ? p.name + ' steht jetzt in „' + String(a.name).replace(RM, '') + '“' : p.name + ' steht frei im Garten'); }
  }
  function placePending(p) {
    var D = M[SC], k = PEND;
    if (k.t === 'obj') {
      var d = DEF[k.k], w = d[2], h = d[3];
      if (k.k === 'beet' || k.k === 'hochbeet') { askName('Wie heißt das Beet?', ['Hochbeet', 'Gemüsebeet', 'Kräuterbeet', 'Blumenbeet'], function (n) { addArea('bed', n, { x: clamp(snap(p.x - w / 2), 0, D.W - w), y: clamp(snap(p.y - h / 2), 0, D.H - h), w: w, h: h }, k.k === 'hochbeet'); }); setMode('sel', true); return; }
      var it = { id: uid(), t: SC === 'in' ? 'furn' : 'obj', k: k.k, x: clamp(snap(p.x - w / 2), 0, D.W - w), y: clamp(snap(p.y - h / 2), 0, D.H - h), w: w, h: h, r: 0 };
      D.items.push(it); SEL = it.id;
    } else if (k.t === 'pl') {
      var pl = k.p; if (!pl) { pl = { name: k.name, diag: '', todos: [], bed: '', at: Date.now() }; plants().push(pl); }
      var s = plSize(pl.name, SC), it2 = { id: uid(), t: 'pl', pid: pid(pl), x: clamp(p.x - s / 2, 0, D.W - s), y: clamp(p.y - s * .9, 0, D.H - s), w: s, h: s };
      M.out.items = M.out.items.filter(function (i) { return i.pid !== it2.pid; }); M.in.items = M.in.items.filter(function (i) { return i.pid !== it2.pid; });
      D.items.push(it2); SEL = it2.id; assignPlant(it2);
      if (!k.p && window.mk) window.mk(pl, 1);
      persistApp(); save(); PEND = null; setMode('sel', true); draw(it2.id); return;
    }
    PEND = null; save(); setMode('sel', true); draw();
  }
  function setMode(m, quiet) {
    MODE = m; if (m !== 'place') PEND = PEND && m === 'sel' ? null : PEND;
    if (wrapOut) wrapOut.classList.toggle('drawing', m !== 'sel');
    var T = { wall: 'Mit dem Finger eine Wand ziehen.', room: 'Ein Rechteck für den Raum ziehen.', bed: 'Ein Rechteck für das Beet ziehen.', place: 'Tippen Sie auf die Stelle, wo es hin soll.' };
    if (hint) { hint.textContent = T[m] || ''; hint.classList.toggle('hide', !T[m]); }
    if (!quiet) drawBar();
  }

  // ---------- Leisten ----------
  function btn(label, fn, cls) { var b = el('button', label, 'small alt' + (cls ? ' ' + cls : '')); b.type = 'button'; b.onclick = fn; return b; }
  function drawBar() {
    if (!bar) return; bar.textContent = '';
    var it = SEL && SEL.charAt(0) !== 'w' ? byId(SEL) : null;
    if (SEL && SEL.charAt(0) === 'w') {
      bar.append(el('span', 'Wand ausgewählt', 'gpl-cap'), btn('Entfernen', function () { M.in.walls.splice(+SEL.slice(1), 1); SEL = null; save(); draw(); }, 'warn'), btn('Fertig', function () { SEL = null; draw(); }));
      return;
    }
    if (it) {
      var p = it.t === 'pl' ? findPlant(it.pid) : null;
      var nm = it.t === 'pl' ? (p ? p.name : 'Pflanze') : it.t === 'bed' || it.t === 'room' ? String(it.name).replace(RM, '') : DEF[it.k] ? DEF[it.k][1] : '';
      bar.append(el('span', nm, 'gpl-cap'));
      if (it.t === 'obj' || it.t === 'furn') bar.append(btn('Drehen', function () { it.r = ((it.r || 0) + 90) % 360; var w = it.w; it.w = it.h; it.h = w; save(); draw(); }));
      if (it.t === 'bed' || it.t === 'room') bar.append(btn('Umbenennen', function () { askName('Neuer Name', [], function (n) { rename(it, n); }, nm); }));
      if (it.t === 'room') bar.append(btn('Einrichten', function () { var n = furnish(it); save(); draw(); toast(n ? 'Möbel hinzugefügt' : 'Für diesen Raum kenne ich keine passenden Möbel'); }));
      if (it.t === 'pl' && p) bar.append(btn('Details', function () { var b = $('bGarten'); setView('liste'); window.OPEN = window.OPEN || {}; window.OPEN[p.name + (p.at || '')] = true; window.OPEN['b:' + (p.bed || '')] = true; if (window.render) window.render(); }));
      var del = btn(it.t === 'pl' ? 'Vom Plan nehmen' : 'Entfernen', function () {
        if (del.dataset.s !== '1') { del.dataset.s = '1'; del.textContent = 'Wirklich?'; setTimeout(function () { del.dataset.s = ''; del.textContent = it.t === 'pl' ? 'Vom Plan nehmen' : 'Entfernen'; }, 3500); return; }
        removeItem(it);
      }, 'warn');
      bar.append(del, btn('Fertig', function () { SEL = null; draw(); }));
      return;
    }
    if (MODE !== 'sel') { bar.append(btn(MODE === 'wall' ? 'Fertig mit Wänden' : 'Abbrechen', function () { PEND = null; setMode('sel'); }, MODE === 'wall' ? 'pri' : '')); return; }
    if (SC === 'out') { bar.append(btn('+ Pflanze', addPlant, 'pri'), btn('+ Beet', function () { quickArea('bed'); }), btn('+ Objekt', function () { pick(OUT); })); if (isPro()) bar.append(btn('Beet ziehen', function () { setMode('bed'); }), btn('Plangröße', resize)); }
    else { bar.append(btn('+ Pflanze', addPlant, 'pri'), btn('+ Raum', function () { quickArea('room'); }), btn('+ Möbel', function () { pick(IN); })); if (isPro()) bar.append(btn('Raum ziehen', function () { setMode('room'); }), btn('Wand ziehen', function () { setMode('wall'); }), btn('Plangröße', resize)); }
  }
  var RS = { kueche: [3.5, 3], bad: [2.5, 2.5], wohn: [4.5, 4], schlaf: [3.5, 3.5], buero: [3, 3], kinder: [3, 3.5], ess: [3.5, 3], flur: [1.6, 4], '': [3, 3] };
  // Raum oder Beet ohne Zeichnen: Namen wählen, Platz und Größe sucht die App
  function quickArea(kind) {
    askName(kind === 'room' ? 'Welcher Raum?' : 'Wie heißt das Beet?', kind === 'room' ? ['Küche', 'Wohnzimmer', 'Schlafzimmer', 'Bad', 'Büro', 'Kinderzimmer', 'Esszimmer', 'Flur'] : ['Gemüsebeet', 'Kräuterbeet', 'Blumenbeet', 'Hochbeet'], function (n) {
      var sz = kind === 'room' ? RS[roomKind(n)] : [2.4, 1.4], spot = freeSpot(SC, sz[0], sz[1], { bed: 1, room: 1, obj: 1 });
      addArea(kind, n, spot, /hochbeet/i.test(n));
    });
  }
  function resize() {
    var D = M[SC];
    sheet('Plangröße in Metern', function (body, close) {
      var row = el('div', null, 'gpl-size'), w = el('input'), h = el('input');
      [[w, D.W, SC === 'out' ? 'Breite' : 'Breite'], [h, D.H, SC === 'out' ? 'Länge' : 'Länge']].forEach(function (a) { var l = el('label'); a[0].type = 'number'; a[0].min = 4; a[0].max = 60; a[0].step = 1; a[0].value = a[1]; a[0].inputMode = 'numeric'; l.append(el('span', a[2]), a[0]); row.append(l); });
      var ok = el('button', 'Übernehmen');
      ok.onclick = function () {
        var nw = clamp(Math.round(+w.value || D.W), 4, 60), nh = clamp(Math.round(+h.value || D.H), 4, 60), ow = D.W, oh = D.H;
        D.W = nw; D.H = nh;
        D.items.forEach(function (i) { i.x = clamp(i.x, 0, Math.max(0, nw - i.w)); i.y = clamp(i.y, 0, Math.max(0, nh - i.h)); });
        if (D.walls) D.walls = D.walls.map(function (q) { return q.map(function (v, k) { var full = k % 2 ? oh : ow, nv = k % 2 ? nh : nw; return v === full ? nv : Math.min(v, nv); }); });
        save(); close(); draw();
      };
      body.append(el('p', SC === 'out' ? 'Wie groß ist Ihr Garten ungefähr?' : 'Wie groß ist Ihre Wohnung ungefähr?', 'note'), row, ok);
    });
  }
  function removeItem(it) {
    var D = M[SC];
    if (it.t === 'bed' || it.t === 'room') {
      D.items = D.items.filter(function (o) { return !(o.t === 'furn' && inside(it, o.x + o.w / 2, o.y + o.h / 2)); });
      var b = bedsList(), i = b.indexOf(it.name); if (i > -1) b.splice(i, 1);
      plants().forEach(function (p) { if (p.bed === it.name) p.bed = ''; });
      D.items = D.items.filter(function (o) { return !(o.t === 'pl' && (findPlant(o.pid) || {}).bed === '' && inside(it, o.x + o.w / 2, o.y + o.h)); });
      persistApp(); if (window.render) window.render();
    }
    D.items = D.items.filter(function (o) { return o !== it; }); SEL = null; save(); draw();
  }
  function rename(it, n) {
    n = n.trim().replace(RM, ''); if (!n) return;
    var old = it.name, name = uniqueName(it.t === 'room' ? '🏠 ' + n : n); if (old === name) return;
    var b = bedsList(), i = b.indexOf(old); if (i > -1) b[i] = name; else b.push(name);
    plants().forEach(function (p) { if (p.bed === old) p.bed = name; });
    try { var L = JSON.parse(localStorage.getItem('gr') || '{}'); if (L[old]) { L[name] = L[old]; delete L[old]; localStorage.setItem('gr', JSON.stringify(L)); } } catch (e) {}
    it.name = name; persistApp(); save(); draw(); if (window.render) window.render();
  }
  function drawTray() {
    if (!tray) return; tray.textContent = '';
    var placed = {}; M.out.items.concat(M.in.items).forEach(function (i) { if (i.pid) placed[i.pid] = 1; });
    var L = plants().filter(function (p) { return !placed[pid(p)] && (SC === 'in' ? isRoom(p.bed) : !isRoom(p.bed)); });
    if (!L.length) return;
    tray.append(el('div', 'Noch nicht im Plan – antippen und platzieren:', 'note'));
    var row = el('div', null, 'gpl-chips');
    L.slice(0, 20).forEach(function (p) { var c = el('button', null, 'gpl-chip'); c.type = 'button'; c.innerHTML = '<svg viewBox="0 0 100 100">' + plantArt(look(p.name), hash(p.name), SC === 'in') + '</svg>'; c.append(el('span', p.name)); c.onclick = function () { PEND = { t: 'pl', p: p }; setMode('place'); }; row.append(c); });
    tray.append(row);
  }
  function pick(LIST) {
    sheet(SC === 'out' ? 'Was soll in den Garten?' : 'Welches Möbelstück?', function (body, close) {
      var g = el('div', null, 'gpl-pick');
      LIST.forEach(function (o) {
        var b = el('button', null, 'gpl-pk'); b.type = 'button';
        var w = o[2], h = o[3], m = Math.max(w, h);
        b.innerHTML = '<svg viewBox="' + (-m * .1) + ' ' + (-m * .1) + ' ' + m * 1.2 + ' ' + m * 1.2 + '"><g transform="translate(' + (m - w) / 2 + ' ' + (m - h) / 2 + ')">' + (o[0] === 'beet' || o[0] === 'hochbeet' ? '<rect width="' + w + '" height="' + h + '" rx=".12" fill="#8a6a4a"/><rect x=".12" y=".12" width="' + (w - .24) + '" height="' + (h - .24) + '" fill="#6b4a32"/>' : objArt(o[0], w, h, 7)) + '</g></svg>';
        b.append(el('span', o[1])); b.onclick = function () { close(); PEND = { t: 'obj', k: o[0] }; setMode('place'); }; g.append(b);
      });
      body.append(g);
    });
  }
  function addPlant() {
    sheet('Welche Pflanze?', function (body, close) {
      var inp = el('input'); inp.type = 'text'; inp.placeholder = SC === 'in' ? 'z. B. Monstera, Orchidee, Kaktus' : 'z. B. Tomate, Rose, Apfelbaum';
      var stage = el('div', null, 'gpl-stage'), cap = el('div', '', 'note'), go = el('button', 'Platzieren'); go.disabled = true;
      var sugg = el('div', null, 'gpl-chips');
      (SC === 'in' ? ['Monstera', 'Orchidee', 'Kaktus', 'Bogenhanf', 'Efeutute', 'Basilikum'] : ['Tomate', 'Rose', 'Lavendel', 'Sonnenblume', 'Salat', 'Apfelbaum']).forEach(function (n) { var c = el('button', n, 'gpl-chip txt'); c.type = 'button'; c.onclick = function () { inp.value = n; preview(); }; sugg.append(c); });
      var tmr;
      function preview() {
        var n = inp.value.trim(); go.disabled = !n; if (!n) { stage.innerHTML = ''; cap.textContent = ''; return; }
        stage.innerHTML = '<svg viewBox="0 0 100 100">' + plantSprite(n, hash(n), SC === 'in', true) + '</svg>';
        cap.textContent = 'So sieht ' + n + ' bei Ihnen aus.';
        clearTimeout(tmr); tmr = setTimeout(function () { refineLook(n, function () { if (inp.value.trim() === n) stage.innerHTML = '<svg viewBox="0 0 100 100">' + plantSprite(n, hash(n), SC === 'in', true) + '</svg>'; }); }, 700);
      }
      inp.oninput = preview; inp.onkeydown = function (e) { if (e.key === 'Enter' && !go.disabled) go.click(); };
      go.onclick = function () { var n = inp.value.trim(); if (!n) return; close(); PEND = { t: 'pl', name: n.charAt(0).toUpperCase() + n.slice(1) }; setMode('place'); };
      body.append(stage, cap, inp, sugg, go); setTimeout(function () { inp.focus(); }, 60);
    });
  }
  function askName(title, chips, fn, val) {
    sheet(title, function (body, close) {
      var inp = el('input'); inp.type = 'text'; inp.value = val || ''; inp.placeholder = 'Name';
      var row = el('div', null, 'gpl-chips'); chips.forEach(function (c) { var b = el('button', c, 'gpl-chip txt'); b.type = 'button'; b.onclick = function () { close(); fn(c); }; row.append(b); });
      var ok = el('button', 'Übernehmen'); ok.onclick = function () { if (!inp.value.trim()) return; close(); fn(inp.value); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') ok.click(); };
      if (chips.length) body.append(row); body.append(inp, ok); setTimeout(function () { inp.focus(); }, 60);
    });
  }
  function sheet(title, build) {
    var ov = el('div', null, 'gpl-ov'), sh = el('div', null, 'gpl-sheet'), hd = el('div', null, 'gpl-shd'), x = el('button', '✕', 'gpl-x');
    x.type = 'button'; x.setAttribute('aria-label', 'Schließen'); hd.append(el('h3', title), x); sh.append(hd);
    function close() { ov.remove(); }
    x.onclick = close; ov.onclick = function (e) { if (e.target === ov) close(); };
    build(sh, close); ov.append(sh); document.body.append(ov);
  }

  // ---------- Pflanze hinzufügen (der eine Weg) ----------
  function addFlow() {
    sheet('Pflanze hinzufügen', function (sh, close) {
      var body = el('div'); sh.append(body);
      function step1(val) {
        body.textContent = '';
        var stage = el('div', null, 'gpl-stage'), inp = el('input'), go = el('button', 'Weiter'), foto = el('button', 'Lieber per Foto erkennen', 'alt'), sugg = el('div', null, 'gpl-chips');
        inp.type = 'text'; inp.placeholder = 'Name, z. B. Tomate oder Monstera'; inp.value = val || ''; go.disabled = !inp.value.trim();
        ['Tomate', 'Rose', 'Basilikum', 'Lavendel', 'Monstera', 'Orchidee'].forEach(function (n) { var c = el('button', n, 'gpl-chip txt'); c.type = 'button'; c.onclick = function () { inp.value = n; prev(); }; sugg.append(c); });
        function prev() { var n = inp.value.trim(); go.disabled = !n; stage.innerHTML = n ? window.GH_PLANT_SVG(n, false) : '<p class="note">Hier erscheint Ihre Pflanze.</p>'; if (n) refineLook(n, function () { if (inp.value.trim() === n) stage.innerHTML = window.GH_PLANT_SVG(n, false); }); }
        inp.oninput = prev; inp.onkeydown = function (e) { if (e.key === 'Enter' && !go.disabled) go.click(); };
        go.onclick = function () { var n = inp.value.trim(); if (n) step2(n.charAt(0).toUpperCase() + n.slice(1)); };
        foto.onclick = function () { close(); var f = $('foto'); if (f) f.click(); };
        body.append(stage, inp, sugg, go, foto); prev(); setTimeout(function () { inp.focus(); }, 60);
      }
      function step2(name) {
        body.textContent = '';
        body.append(el('p', 'Wo steht ' + name + '?', 'gpl-q'));
        var row = el('div', null, 'gpl-chips');
        bedsList().forEach(function (b) { var c = el('button', (isRoom(b) ? '' : '🟫 ') + b, 'gpl-chip txt'); c.type = 'button'; c.onclick = function () { done(name, b); }; row.append(c); });
        var nb = el('button', '+ Neues Beet', 'gpl-chip txt'), nr = el('button', '+ Neuer Raum', 'gpl-chip txt'), no = el('button', 'Weiß ich noch nicht', 'gpl-chip txt');
        nb.type = nr.type = no.type = 'button';
        nb.onclick = function () { newPlace(name, false); }; nr.onclick = function () { newPlace(name, true); }; no.onclick = function () { done(name, ''); };
        row.append(nb, nr, no); body.append(row);
        var back = el('button', 'Zurück', 'alt small'); back.onclick = function () { step1(name); }; body.append(back);
      }
      function newPlace(name, room) {
        body.textContent = ''; body.append(el('p', room ? 'Welcher Raum?' : 'Wie heißt das neue Beet?', 'gpl-q'));
        var inp = el('input'); inp.type = 'text'; inp.placeholder = room ? 'z. B. Wohnzimmer' : 'z. B. Gemüsebeet';
        var row = el('div', null, 'gpl-chips');
        (room ? ['Wohnzimmer', 'Küche', 'Schlafzimmer', 'Bad', 'Büro'] : ['Gemüsebeet', 'Kräuterbeet', 'Blumenbeet', 'Hochbeet']).forEach(function (n) { var c = el('button', n, 'gpl-chip txt'); c.type = 'button'; c.onclick = function () { inp.value = n; ok.click(); }; row.append(c); });
        var ok = el('button', 'Übernehmen');
        ok.onclick = function () { var v = inp.value.trim().replace(RM, ''); if (!v) return; v = v.charAt(0).toUpperCase() + v.slice(1); var b = room ? '🏠 ' + v : v; if (bedsList().indexOf(b) < 0) bedsList().push(b); done(name, b); };
        inp.onkeydown = function (e) { if (e.key === 'Enter') ok.click(); };
        body.append(row, inp, ok); setTimeout(function () { inp.focus(); }, 60);
      }
      function done(name, bed) {
        close();
        var np = { name: name, diag: '', todos: [], bed: bed, at: Date.now() };
        plants().push(np); window.OPEN = window.OPEN || {}; window.OPEN['b:' + bed] = true;
        persistApp(); if (window.mk) window.mk(np, 1); if (window.render) window.render();
        toast(name + ' ist angelegt. Der Pflegeplan erscheint gleich im Plan.');
        if (typeof drawToday === 'function') setTimeout(drawToday, 400);
      }
      step1('');
    });
  }
  window.GH_ADD_PLANT = addFlow;

  // ---------- Garten-Seite neu ordnen ----------
  var G = $('garten-s');
  function setView(v) {
    VIEW = v; try { localStorage.setItem('gview', v); } catch (e) {}
    if (!G) return;
    G.classList.toggle('gv-map', v !== 'liste');
    Array.prototype.forEach.call(segB.children, function (b) { b.classList.toggle('on', b.dataset.v === v); });
    if (v !== 'liste') { SC = v === 'wohnung' ? 'in' : 'out'; SEL = null; PEND = null; MODE = 'sel'; syncAreas(); setMode('sel', true); draw(); }
  }
  var segB;
  if (G) {
    segB = el('div', null, 'seg gpl-seg');
    [['liste', 'Liste'], ['garten', 'Garten'], ['wohnung', 'Wohnung']].forEach(function (a) { var b = el('button', a[1], 'alt'); b.type = 'button'; b.dataset.v = a[0]; b.onclick = function () { setView(a[0]); }; segB.append(b); });
    var first = G.querySelector('h2'); if (first) first.classList.add('gpl-hide-h');
    G.insertBefore(segB, G.children[1] || null);
    // Formulare hinter "+ Neu anlegen"
    var form = el('div', null, 'card gpl-new hide'), tog = el('button', '+ Pflanze hinzufügen', 'gpl-newbtn'); tog.type = 'button';
    tog.onclick = addFlow;
    var H = Array.prototype.filter.call(G.querySelectorAll('h2'), function (h) { return /Neu anlegen|Innen/.test(h.textContent); });
    ['bedname', 'bBed', 'pname', 'pbed', 'bAdd', 'roomname', 'roomlage', 'bRoom'].forEach(function (id, n) {
      var e = $(id); if (!e) return;
      if (id === 'bedname') form.append(el('b', 'Beet'));
      if (id === 'pname') form.append(el('b', 'Pflanze'));
      if (id === 'roomname') form.append(el('b', 'Raum in der Wohnung'));
      form.append(e);
    });
    H.forEach(function (h) { h.remove(); });
    var liste = $('liste'); if (liste) { liste.after(tog); tog.after(form); }
    // Kartenansicht
    wrapOut = el('div', null, 'gpl-wrap');
    hint = el('div', '', 'gpl-hint hide');
    box = el('div', null, 'gpl-box');
    svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'gpl-svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Plan');
    box.append(svg, hint);
    bar = el('div', null, 'gpl-bar'); tray = el('div', null, 'gpl-tray');
    wrapOut.append(box, bar, tray);
    G.insertBefore(wrapOut, segB.nextSibling);
    svg.addEventListener('pointerdown', pDown); svg.addEventListener('pointermove', pMove); svg.addEventListener('pointerup', pUp); svg.addEventListener('pointercancel', pUp);
    svg.addEventListener('wheel', onWheel, { passive: false });
    zoomButtons().forEach(function (b) { box.append(b); });
    // Wenn die Liste neu gezeichnet wird, auch den Plan auffrischen
    var r0 = window.render;
    if (typeof r0 === 'function') window.render = function () { var x = r0.apply(this, arguments); if (VIEW !== 'liste' && !drag) { syncAreas(); draw(); } return x; };
    setView(VIEW);
  }

  // ---------- Startseite: "Heute zu tun" statt doppelter Kacheln ----------
  var home = $('home');
  function iso(z) { z = new Date(z); return z.getFullYear() + '-' + ('0' + (z.getMonth() + 1)).slice(-2) + '-' + ('0' + z.getDate()).slice(-2); }
  function mon() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
  function weekTasks() {
    var s = iso(mon()), e = iso(new Date(mon().getTime() + 6 * 864e5)), L = [];
    plants().forEach(function (p) {
      (p.todos || []).forEach(function (t) { if (!t.done) L.push({ t: t, p: p, pri: p.pri || 2 }); });
      (p.cal2 || []).forEach(function (t) {
        if (t.done) return; var d = t.dd || (p.cs ? iso(new Date(new Date(p.cs + 'T12:00:00').getTime() + t.wk * 6048e5)) : s);
        if (d <= e) L.push({ t: t, p: p, pri: t.pri || 2 });
      });
    });
    (window.GH_TK || []).forEach(function (t) { if (!t.done && (t.dd || t.due || t.from || s) <= e) L.push({ t: t, own: 1, pri: t.pri || 2 }); });
    L.sort(function (a, b) { return b.pri - a.pri; });
    return L;
  }
  var today;
  function drawToday() {
    if (!today) return; today.textContent = '';
    var L = weekTasks(), hd = el('div', null, 'gpl-thd');
    hd.append(el('h3', 'Diese Woche'), el('span', L.length ? (L.length === 1 ? '1 Aufgabe offen' : L.length + ' Aufgaben offen') : 'Alles erledigt', 'note'));
    today.append(hd);
    if (!L.length) { today.append(el('p', plants().length ? 'Gut gemacht. Neue Aufgaben erscheinen hier von selbst.' : 'Legen Sie Ihre erste Pflanze an, dann erscheinen hier die Aufgaben.', 'note')); if (!plants().length) { var fp = el('button', '+ Erste Pflanze hinzufügen'); fp.type = 'button'; fp.onclick = addFlow; today.append(fp); return; } }
    L.slice(0, 4).forEach(function (x) {
      var row = el('label', null, 'gpl-task'), k = el('input'); k.type = 'checkbox';
      k.onchange = function () { x.t.done = true; row.classList.add('done'); persistApp(); try { if (window.GH_TKSAVE) window.GH_TKSAVE(); } catch (e) {} setTimeout(function () { drawToday(); if (window.render) window.render(); }, 450); };
      var tx = el('span'); tx.append(el('span', x.t.t)); if (x.p) tx.append(el('small', x.p.name)); row.dataset.pri = x.pri; row.append(el('i', null, 'pd'));
      row.prepend(k); row.append(tx); var pdot = row.querySelector('.pd'); row.append(pdot); today.append(row);
    });
    plants().forEach(function (p) { if (p.at && p.todos && p.todos.length && p.todos.every(function (t) { return t.done; }) && !p.check && Date.now() - p.at > 6048e5) today.append(el('div', 'Kontrollfoto fällig: ' + p.name, 'note')); });
    var more = el('button', L.length > 4 ? 'Alle ' + L.length + ' Aufgaben im Plan' : 'Zum Plan', 'alt small'); more.type = 'button';
    more.onclick = function () { var b = $('bWoche'); if (b) b.click(); }; today.append(more);
  }
  window.addEventListener('gh-mode', function () { drawToday(); if (VIEW !== 'liste') draw(); });
  if (home) {
    today = el('div', null, 'card gpl-today');
    var rem = $('remind'); if (rem) { rem.classList.add('gpl-hide-rem'); rem.before(today); } else home.append(today);
    ['bAsk', 'bWoche', 'bGarten'].forEach(function (id) { var t = $(id); if (t) t.classList.add('gpl-dup'); });
    var t3 = $('bGarten3');
    if (t3) {
      var em = t3.querySelector('.em'), keep = em ? em.outerHTML : '';
      t3.classList.remove('wide'); t3.innerHTML = keep + 'Gartenplan<small>Garten und Wohnung</small>';
      t3.onclick = function () { var b = $('bGarten'); if (b) b.click(); setView('garten'); };
    }
    Array.prototype.forEach.call(home.querySelectorAll('.tile.t5.wide'), function (t) { if (t.id !== 'bGarten2') t.classList.remove('wide'); });
    drawToday();
    var sh0 = window.show; window.show = function (id) { var x = sh0.apply(this, arguments); if (id === 'home') drawToday(); return x; };
  }
})();
