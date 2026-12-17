// Gartenhelfer – Startseite: ruhige, typografische Begrüßung mit einem Zweig in Linienzeichnung,
// der zur Jahreszeit passt und sich beim Öffnen einmal selbst zeichnet.
(function () {
  'use strict';
  var hero = document.querySelector('#home .hero'); if (!hero) return;
  var m = new Date().getMonth() + 1, season = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  hero.classList.add('gh-hero2', 's-' + season);

  // Zweig: geschwungener Stiel, Blätter abwechselnd, dazu Beeren, Blüten oder Herbstlaub
  function branch() {
    var P = [[176, -6], [150, 52], [118, 96], [62, 188]];
    function at(t) { var u = 1 - t; return [u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0], u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]]; }
    var s = '<path class="ln" pathLength="1" d="M' + P[0] + ' C' + P[1] + ' ' + P[2] + ' ' + P[3] + '"/>';
    var n = 9, extra = '';
    for (var i = 0; i < n; i++) {
      var t = .1 + i * .095, a = at(t), b = at(t + .01), ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, side = i % 2 ? 1 : -1, sc = 1.15 - i * .05;
      var leaf = 'M0 0 C7 -9 20 -9 30 0 C20 9 7 9 0 0Z M2 0 H27';
      s += '<path class="lf" pathLength="1" style="--d:' + (.35 + i * .09).toFixed(2) + 's" transform="translate(' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ') rotate(' + (ang + side * 58).toFixed(0) + ') scale(' + sc.toFixed(2) + ')" d="' + leaf + '"/>';
      if (season === 'winter' && i % 3 === 1) extra += '<circle class="dot" style="--d:' + (1.2 + i * .05).toFixed(2) + 's" cx="' + (a[0] - side * 8).toFixed(1) + '" cy="' + (a[1] + 6).toFixed(1) + '" r="3.4"/><circle class="dot" style="--d:' + (1.25 + i * .05).toFixed(2) + 's" cx="' + (a[0] - side * 3).toFixed(1) + '" cy="' + (a[1] + 11).toFixed(1) + '" r="2.8"/>';
      if (season === 'spring' && i % 3 === 0) { var bl = ''; for (var k = 0; k < 5; k++) bl += '<ellipse rx="2.6" ry="5" cy="-5" transform="rotate(' + k * 72 + ')"/>'; extra += '<g class="fl" style="--d:' + (1.2 + i * .05).toFixed(2) + 's" transform="translate(' + (a[0] + side * 12).toFixed(1) + ' ' + (a[1] - 4).toFixed(1) + ')">' + bl + '<circle r="1.8"/></g>'; }
    }
    return '<svg class="gh-branch" viewBox="0 0 190 200" aria-hidden="true"><g class="sw">' + s + extra + '</g></svg>';
  }
  var art = document.createElement('div'); art.className = 'gh-art'; art.innerHTML = branch();
  hero.prepend(art);

  // Tipp ohne Emoji und Vorsilbe, nur der Satz
  var tip = document.getElementById('htip');
  function cleanTip() {
    if (!tip) return; var t = tip.textContent; if (!/Tipp:/.test(t)) return;
    var x = t.replace(/^.*?Tipp:\s*/, '').replace(/^(Frühling|Sommer|Herbst|Winter):\s*/, '');
    tip.textContent = x;
  }
  cleanTip(); if (tip) new MutationObserver(cleanTip).observe(tip, { childList: true, characterData: true, subtree: true });
})();
