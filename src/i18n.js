// Text aus den Sprachdateien (i18n/*.json). Verwendung: <b {...tr('Diese Woche')} />
// Übersetzte Texte bekommen translate="no", damit gh-i18n.js sie nicht noch einmal übersetzt.
// Fehlt eine Übersetzung, bleibt der Text deutsch und gh-i18n.js kümmert sich darum.
export function tr(text) {
  const out = window.GH_T ? window.GH_T(text) : text;
  return out === text ? { children: text } : { children: out, translate: false };
}
