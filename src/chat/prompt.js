// Anweisung an die KI: wer sie ist, was im Garten steht und wie sie antworten soll
import { beds, gardenerPrompt, ownTasks, plants, shopping } from '../legacy.js';
import { isoDay } from '../tasks.js';
import { weatherText } from '../weather/forecast.js';

const LANGUAGES = { en: 'Englisch', fr: 'Französisch', it: 'Italienisch', tr: 'Türkisch' };

function gardenState() {
  const open = (list) => (list || []).filter((x) => !x.done);
  const shop = open(shopping()).map((x) => x.t).slice(0, 20);
  const names = plants().slice(0, 30).map((p) => p.name + (p.bed ? ` (Beet: ${p.bed})` : ' (ohne Beet)'));
  const tasks = open(ownTasks()).map((t) => t.t);
  for (const p of plants()) tasks.push(...open([...(p.todos || []), ...(p.cal2 || [])]).map((t) => p.name + ': ' + t.t));
  return `Aktueller Garten der Person. Einkaufsliste (offen): ${shop.join(', ') || 'leer'}. Beete: ${beds().slice(0, 20).join(', ') || 'keine'}. ` +
    'Namen mit 🏠 am Anfang sind Räume der Wohnung, Pflanzen dort sind Zimmerpflanzen. ' +
    `Pflanzen: ${names.join(', ') || 'keine'}. Offene Aufgaben: ${tasks.slice(0, 25).map((t) => t.slice(0, 70)).join('; ') || 'keine'}. `;
}

export function systemPrompt() {
  const language = LANGUAGES[localStorage.getItem('gl')] || 'Deutsch';
  const now = new Date();
  const today = now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return gardenerPrompt() + `Heute ist der ${today} (${isoDay(now)}). ` + weatherText() + gardenState() +
    `Antworte auf ${language} in einfacher, warmer Sprache ohne Fachbegriffe. ` +
    `Halte dich kurz: meist 2 bis 4 Sätze. Nur wenn die Frage es braucht (Anleitung, mehrere Schritte, Sicherheit), werde ausführlicher, aber höchstens etwa 150 Wörter und mit kurzen nummerierten Schritten. Beginne direkt mit der Antwort. Kein Markdown, keine Sternchen, keine Überschriften. ` +
    `Wenn dir eine wichtige Angabe fehlt, frage am Ende in einem Satz danach. Rate bei Giftigkeit, Pilzen oder Gesundheit von Haustieren im Zweifel zur Rückfrage bei Fachleuten. ` +
    `Du hast das Werkzeug garten_eintragen. Rufe es auf, wenn die Person Pflanzen, Beete oder Vorhaben nennt, die oben noch fehlen (zum Beispiel trägt "die Karotten im Hochbeet" die Pflanze Karotten und das Beet Hochbeet ein), oder wenn deine Antwort eine konkrete Aufgabe mit passendem Zeitpunkt enthält (zum Beispiel "in 2 Wochen düngen"), höchstens 3 Aufgaben pro Antwort und keine allgemeinen Tipps. ` +
    `Was oben schon steht, auch in anderer Schreibweise oder in Einzahl oder Mehrzahl, trägst du nicht noch einmal ein. Nutze für Beete und Pflanzen die Namen von oben. ` +
    `Wenn die Person sagt, dass sie etwas braucht, kaufen will oder auf die Einkaufsliste setzen möchte, oder wenn deine Antwort eine Anschaffung empfiehlt, ohne die die Aufgabe nicht geht (zum Beispiel Schneckenkorn gegen Schnecken), trage es unter einkauf ein, höchstens 3 Dinge mit kurzem Namen. ` +
    `Bei reinen Wissensfragen rufst du das Werkzeug nicht auf. Schreibe nicht selbst, was eingetragen wurde, die App zeigt es an. Behaupte nie, etwas eingetragen zu haben, wenn du das Werkzeug in dieser Antwort nicht aufrufst.`;
}
