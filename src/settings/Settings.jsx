// Einstellungen. Angewendet werden sie in index.html, damit Farben und Schrift schon beim Laden stimmen.
import { useEffect, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { accountCard, changeSettings, go, languageRow, modePicker, onShow, settings, showTutorial, useGardenData, zoom } from '../legacy.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { LegacyNode } from '../ui/LegacyNode.jsx';
import { deleteAll } from './deleteAll.js';
import { EXPERIENCE, LOOK, REMINDERS, SPEECH_AUTO, SPEECH_RATE } from './options.js';
import { PlaceInput } from './PlaceInput.jsx';
import './settings.css';

function Card({ title, pro, children }) {
  return <div class={'card' + (pro ? ' gh-pro' : '')}><h3 {...tr(title)} />{children}</div>;
}

function Choice({ label, name, options, pro }) {
  const value = settings()[name];
  const cls = pro ? ' gh-pro' : '';
  return (
    <>
      <b class={'label' + cls} {...tr(label)} />
      <div class={'seg' + cls}>
        {options.map(([text, option]) => (
          <button key={text} class={'alt' + (value === option ? ' on' : '')} aria-pressed={value === option} onClick={() => changeSettings({ [name]: option })} {...tr(text)} />
        ))}
      </div>
    </>
  );
}

function NameInput() {
  // Eigener Zustand, damit ein Leerzeichen am Ende beim Tippen stehen bleibt
  const [text, setText] = useState(settings().name);
  function onInput(e) {
    setText(e.currentTarget.value);
    changeSettings({ name: e.currentTarget.value.trim().slice(0, 20) });
  }
  return <input id="sName" type="text" placeholder="Ihr Vorname" autocomplete="given-name" value={text} onInput={onInput} />;
}

export function Settings() {
  useGardenData();
  // Beim Öffnen neu aufbauen, damit Name und Bedienung den aktuellen Stand zeigen
  const [visit, setVisit] = useState(0);
  useEffect(() => onShow((screen) => { if (screen === 'set-s') setVisit((n) => n + 1); }), []);

  return (
    <>
      <button class="back" onClick={() => go('start')} {...tr('← Zurück')} />
      <h2 {...tr('⚙️ Einstellungen')} />
      <div class="card gh-setx">
        <h3 {...tr('Bedienung')} />
        <p class="note" {...tr('Wie möchten Sie die App nutzen? Sie können jederzeit wechseln.')} />
        <LegacyNode key={visit} make={modePicker} />
        <button type="button" class="alt" onClick={showTutorial} {...tr('Einführung noch einmal ansehen')} />
      </div>
      <Card title="👤 Mein Profil">
        <NameInput key={visit} />
        <div class="note" {...tr('Damit begrüße ich Sie auf der Startseite.')} />
      </Card>
      <Card title="🌿 Mein Garten">
        <b {...tr('Wo liegt Ihr Garten? (Ort oder Region)')} />
        <div class="place"><PlaceInput value={settings().reg} onPick={(reg) => changeSettings({ reg })} /></div>
        <Choice label="Wie viel Erfahrung haben Sie?" name="erf" options={EXPERIENCE} />
        <div class="note" {...tr('Damit passen sich Tipps und Antworten an.')} />
      </Card>
      <Card title="🎨 Aussehen">
        <b {...tr('Schriftgröße')} />
        <div class="seg">
          <button class="alt" aria-label="Schrift kleiner" onClick={() => zoom(-0.1)}>A−</button>
          <button class="alt" aria-label="Schrift größer" onClick={() => zoom(0.1)}>A+</button>
        </div>
        {LOOK.map(([label, name, options, pro]) => <Choice key={name} label={label} name={name} options={options} pro={pro} />)}
      </Card>
      <Card title="🔊 Vorlesen">
        <Choice label="Tempo" name="rate" options={SPEECH_RATE} pro />
        <Choice label="Foto-Ergebnis automatisch vorlesen" name="auto" options={SPEECH_AUTO} />
      </Card>
      <Card title="🔔 Erinnerungen" pro>
        <Choice label="Erinnerungen auf der Startseite" name="rem" options={REMINDERS} />
      </Card>
      <Card title="🌐 Sprache">
        <LegacyNode make={languageRow} />
        <p class="note" {...tr('Die App wird übersetzt, und die KI antwortet in dieser Sprache.')} />
      </Card>
      <LegacyNode make={accountCard} />
      <Card title="🗂 Meine Daten">
        <p class="note" {...tr('Pflanzen, Beete, Einkaufsliste und Einstellungen sind auf diesem Gerät gespeichert. Mit Konto werden sie zusätzlich in Ihrem Konto gesichert, und „Alle Daten löschen“ leert auch diese Sicherung. Das Konto selbst löschen Sie unter „Mein Konto“.')} />
        <ConfirmButton class="alt" text="Alle Daten löschen" ask="Wirklich alles löschen? Noch einmal tippen" ms={5000} action={deleteAll} />
      </Card>
      <Card title="ℹ️ Über Gartenhelfer">
        <div class="note" {...tr('Version 1.0. Die KI kann sich irren. Fragen Sie im Zweifel im Gartencenter nach.')} />
      </Card>
    </>
  );
}
