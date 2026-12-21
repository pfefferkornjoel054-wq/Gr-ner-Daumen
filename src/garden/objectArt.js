// Zeichnet Gegenstände und Möbel als SVG-Text
import { random } from './random.js';

// Zeichnung eines Objekts im Feld w×h (Meter, Ursprung oben links)
export function objectArt(k, w, h, seed) {
  var r = random(seed), s = '', i, sw = .04, line = 'stroke="#6b5b4a" stroke-width="' + sw + '"';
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
