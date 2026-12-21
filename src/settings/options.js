// Auswahlmöglichkeiten: [Beschriftung, gespeicherter Wert]
const ON_OFF = [['An', 1], ['Aus', 0]];

export const EXPERIENCE = [['Keine Angabe', ''], ['Anfänger', 'Anfänger'], ['Etwas', 'mit etwas Erfahrung'], ['Viel', 'sehr erfahren']];
export const SPEECH_RATE = [['Langsam', 0.7], ['Normal', 0.9], ['Schneller', 1.1]];
export const SPEECH_AUTO = ON_OFF;
export const REMINDERS = ON_OFF;
export const THEME = [['Automatisch', 'auto'], ['Hell', 'light'], ['Dunkel', 'dark']];

// Aussehen: [Überschrift, Einstellung, Möglichkeiten, nur in der Profi-Bedienung]
export const LOOK = [
  ['Darstellung', 'theme', THEME],
  ['Farbe', 'col', [['🌿 Grün', 'g'], ['💧 Blau', 'b'], ['🌸 Rosa', 'r'], ['🍊 Orange', 'o']], true],
  ['Kontrast', 'con', [['Normal', 0], ['Hoch', 1], ['☀️ Sonne', 2]]],
  ['Schriftart', 'fnt', [['Standard', ''], ['Mit Serifen', 'Georgia,serif'], ['Sehr klar', 'Verdana,Tahoma,sans-serif']], true],
  ['Zeilenabstand', 'lh', [['Normal', 1.5], ['Weit', 1.8], ['Sehr weit', 2.1]], true],
  ['Startbild oben', 'hero', ON_OFF, true]
];
