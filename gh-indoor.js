// Bereich "Innen": Räume der Wohnung mit Zimmerpflanzen.
// Ein Raum ist technisch ein Beet, dessen Name mit "🏠 " beginnt. So funktionieren Aufgaben, Plan,
// Einkauf, Chat und Cloud-Sync ohne Datenbank-Änderung. Die Lichtlage der Räume steht in 'gr'.
(function () {
  var MARK = '🏠 ';
  var LAGEN = [
    ['Südfenster (sehr hell)', 'Südfenster, sehr hell'],
    ['Ost- oder Westfenster (hell)', 'Ost- oder Westfenster, hell'],
    ['Nordfenster (wenig Licht)', 'Nordfenster, wenig Licht'],
    ['Weiter weg vom Fenster (schattig)', 'weit weg vom Fenster, schattig']
  ];
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x != null) e.textContent = x; if (c) e.className = c; return e; }
  function isRoom(b) { return typeof b === 'string' && b.indexOf('🏠') === 0; }
  function lagen() { try { return JSON.parse(localStorage.getItem('gr') || '{}') || {}; } catch (e) { return {}; } }
  function saveLagen(o) { try { localStorage.setItem('gr', JSON.stringify(o)); } catch (e) {} }
  function iso(z) { z = new Date(z); return z.getFullYear() + '-' + ('0' + (z.getMonth() + 1)).slice(-2) + '-' + ('0' + z.getDate()).slice(-2); }
  function mon() { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
  function cl(n, d, m) { n = Math.round(+n); return n >= 1 && n <= (m || 3) ? n : d; }
  window.GH_isRoom = isRoom;

  // 1) Formular "Raum anlegen" unter dem Pflanzen-Formular
  var anchor = $('bAdd');
  if (anchor && !$('roomname')) {
    var h = el('h2', '🏠 Innen: Raum anlegen');
    var inp = el('input'); inp.id = 'roomname'; inp.type = 'text'; inp.placeholder = 'Neuer Raum, z. B. Wohnzimmer';
    var sel = el('select'); sel.id = 'roomlage';
    sel.style.cssText = 'font:inherit;padding:12px;border-radius:12px;width:100%;margin:8px 0;background:var(--card);color:var(--tx);border:2px solid var(--bd)';
    LAGEN.forEach(function (l) { var o = el('option', l[0]); o.value = l[1]; sel.append(o); });
    var btn = el('button', '+ Raum anlegen', 'alt'); btn.id = 'bRoom';
    btn.onclick = function () {
      var v = inp.value.trim().replace(/^🏠\s*/, '');
      if (!v) return;
      var name = MARK + v.charAt(0).toUpperCase() + v.slice(1);
      var beds = window.beds;
      if (!beds || beds.indexOf(name) > -1) return;
      beds.push(name);
      var L = lagen(); L[name] = sel.value; saveLagen(L);
      inp.value = '';
      window.OPEN = window.OPEN || {}; window.OPEN['b:' + name] = true;
      if (window.saveX) window.saveX();
      if (window.render) window.render();
    };
    anchor.after(h, inp, sel, btn);
  }

  // 2) Darstellung: Räume mit Haus-Symbol statt Beet-Symbol, Wörter "Raum" statt "Beet"
  function polish() {
    var root = $('liste'); if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('button'), function (b) {
      var t = b.textContent;
      if (t.indexOf('🟫 🏠') === 0) { b.textContent = t.slice(3); return; }
      if (t.indexOf('Beet entfernen') === 0 || t.indexOf('Wirklich? Pflanzen bleiben erhalten') === 0) {
        var box = b.parentNode, prev = box && box.previousElementSibling;
        if (prev && prev.textContent.indexOf('🏠') === 0 && t === 'Beet entfernen') b.textContent = 'Raum entfernen';
      }
    });
    Array.prototype.forEach.call(root.querySelectorAll('p.note'), function (p) {
      var box = p.parentNode, prev = box && box.previousElementSibling;
      if (prev && prev.textContent.indexOf('🏠') === 0 && p.textContent === 'Noch keine Pflanzen in diesem Beet.') p.textContent = 'Noch keine Pflanzen in diesem Raum.';
    });
    Array.prototype.forEach.call(root.querySelectorAll('b'), function (b) {
      if (b.textContent.indexOf('🟫 🏠') === 0) b.textContent = b.textContent.slice(3);
    });
    var L = lagen();
    Array.prototype.forEach.call(root.querySelectorAll('button.alt'), function (b) {
      Object.keys(L).forEach(function (n) {
        if (b.textContent.indexOf(n + ' ·') === 0 && !b.dataset.lage) {
          b.dataset.lage = '1';
          var s = el('div', L[n], 'note'); s.style.margin = '-6px 0 10px';
          b.after(s);
        }
      });
    });
  }
  var r0 = window.render;
  if (typeof r0 === 'function') {
    window.render = function () { var x = r0.apply(this, arguments); try { polish(); } catch (e) {} return x; };
    try { window.render(); } catch (e) {}
  }

  // 3) Pflegeplan für Zimmerpflanzen: eigene Aufgaben (Gießen, Düngen, Licht, Heizungsluft)
  var mk0 = window.mk;
  if (typeof mk0 === 'function') {
    window.mk = async function (p, b) {
      if (!p || !isRoom(p.bed)) return mk0.apply(this, arguments);
      var lage = lagen()[p.bed] || '';
      var raum = p.bed.replace(/^🏠\s*/, '');
      try {
        var r = await window.ai((window.GB || '') + 'Heute ist der ' + new Date().toLocaleDateString('de-DE') +
          '. Zimmerpflanze: "' + p.name + '"' + (p.diag ? ' (Problem: ' + p.diag + ')' : '') +
          ', steht im Raum "' + raum + '"' + (lage ? ' (Lage: ' + lage + ')' : '') +
          '. Erstelle einen Pflegeplan für die nächsten 4 Wochen mit höchstens 2 Aufgaben pro Woche für eine Pflanze in der Wohnung. ' +
          'Berücksichtige Jahreszeit, Licht am Standort und Heizungsluft: Gießen nach Fingerprobe, Düngen, Blätter abstauben, Drehen zum Licht, Standort prüfen, Umtopfen nur wenn nötig. ' +
          'Bewerte, wie wichtig die Pflanze jetzt ist. Antworte NUR mit JSON: {"prioritaet":Zahl 1 bis 3 (3 ist dringend),"aufgaben":[{"woche":Zahl 1 bis 4,"text":"kurz in einfachem Deutsch","prioritaet":Zahl 1 bis 3,"aufwand":Zahl 1 bis 3}]}',
          { json: true, cache: false, modelTier: 'quick' });
        p.pri = cl(r.prioritaet, 2); p.cs = iso(mon());
        p.cal2 = (r.aufgaben || []).slice(0, 8).map(function (x) {
          return { t: String(x.text || '').slice(0, 120), wk: cl(x.woche, 1, 4) - 1, pri: cl(x.prioritaet, p.pri), eff: cl(x.aufwand, 2), done: false };
        }).filter(function (x) { return x.t; });
        if (window.save2) window.save2();
        if (window.render) window.render();
        if (window.toast) window.toast('Plan und Priorität für ' + p.name + ' sind im Wochenplan');
      } catch (e) {
        if (b && window.toast) window.toast('Der Plan ist gerade nicht möglich. Bitte später noch einmal versuchen.');
      }
    };
  }
})();
