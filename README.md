# Gartenhelfer (Grüner Daumen)

Garten-App mit großer Schrift und einfacher Sprache. Läuft als Web-App auf Vercel, Konten und Daten über Supabase.

## Einrichtung in Supabase (SQL Editor, je einmal ausführen)
1. `supabase-setup.sql` – Tabelle für die Gartendaten
2. `supabase-update-2.sql` – KI-Tageslimit und „Konto löschen“
3. `supabase-update-3.sql` – Fotos in der Cloud (privater Speicher „fotos“)

## Vercel
- `ANTHROPIC_API_KEY` – Schlüssel für die KI (nur auf dem Server)
- `ALLOWED_ORIGIN` – Adresse der App, z. B. `https://deine-app.vercel.app`
- Fehler der Nutzer: Vercel → Projekt → Logs, nach „App-Fehler“ filtern

## Wetter und Anleitungen
- `api/weather.js` holt die Vorhersage für den eingetragenen Ort beim norwegischen Wetterdienst MET Norway (kostenlos, weltweit, Quellenangabe nötig). Kein Schlüssel nötig.
- `src/weather/` – Wetterkarte, Hinweise zu Regen, Frost und Hitze, Gießaufgaben auf trockene Tage legen
- `src/howto/` – „So geht’s“: Anleitung zu jeder Aufgabe, je nach Erfahrung unterschiedlich genau

## Aufbau
Die App zieht Bildschirm für Bildschirm auf das Framework Preact um.
- `src/` – neuer Code. Schon umgezogen: Startseite (`src/home/`), Einkaufszettel (`src/shop/`) und Chat (`src/chat/`)
- `src/legacy.js` – einzige Verbindung zwischen neuem und altem Code
- `app/` – daraus erzeugte Dateien, nicht von Hand ändern. Nach Änderungen in `src/`: `npm run bundle` und `app/` mit einchecken
- `index.html` und `gh-*.js` – alle anderen Bildschirme

## Rückmeldungen von Testern
`testen.html` – Fragebogen mit kleinen Aufgaben, Adresse `/testen.html`. Speichert nichts auf dem Server: Die Antworten gehen als Text über die Teilen-Funktion des Handys hinaus.

## Tests
```
npm install
npx playwright install chromium
npm test
```
Die Tests laufen auch automatisch bei jedem Pull Request (GitHub → Actions).
Nach Änderungen an App-Dateien in `sw.js` die `VERSION` erhöhen, damit alle Geräte die neue Fassung laden.
