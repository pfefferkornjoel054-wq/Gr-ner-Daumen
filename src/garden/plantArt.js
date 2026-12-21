// Zeichnet Pflanzen als SVG-Text. Aussehen: f = Form, g = Blattfarbe, b = Blüte, fr = Frucht, h = Höhe in Metern
import { clamp } from './geometry.js';
import { hash, random } from './random.js';

export const FORMS = ['aufrecht', 'busch', 'rosette', 'monstera', 'halme', 'kaktus', 'baum', 'blume', 'ranke'];
const KNOWN = [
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

export const lookKey = (name) => String(name || '').toLowerCase().trim();

// Aussehen nach dem Namen; Unbekanntes bekommt eine zufällige, aber immer gleiche Form
export function knownLook(name) {
  const key = lookKey(name);
  const known = KNOWN.find(([pattern]) => pattern.test(key));
  if (known) return known[1];
  return { f: ['busch', 'aufrecht', 'rosette', 'blume'][Math.floor(random(hash(key))() * 4)], g: '#3f7a3a', h: 0.6 };
}

function shade(c, p) { var n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; function f(x) { return clamp(Math.round(x + (p > 0 ? (255 - x) * p : x * p)), 0, 255); } return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
// Zeichnet eine Pflanze in ein Feld 0..100 (Fuß bei 50/97). pot = im Topf.
export function plantArt(L, seed, pot) {
  var r = random(seed), g = L.g || '#3f7a3a', g2 = shade(g, .22), g3 = shade(g, -.25), s = '', by = pot ? 74 : 97, i, a, x, y;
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

// Wie plantArt, aber leicht im Wind bewegt; grow: wächst beim Erscheinen
export function plantSprite(look, seed, pot, grow) {
  return `<g class="gpl-grow${grow ? ' on' : ''}"><g class="gpl-sway" style="animation-delay:-${((seed % 3000) / 1000).toFixed(2)}s">${plantArt(look, seed, pot)}</g></g>`;
}
