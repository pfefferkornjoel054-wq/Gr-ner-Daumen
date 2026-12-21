// Spracheingabe über das Mikrofon
import { useRef, useState } from 'preact/hooks';

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const NOT_ALLOWED = 'Das Mikrofon ist nicht erlaubt. Erlauben Sie es in den Einstellungen Ihres Browsers oder Handys.';
const FAILED = 'Die Spracherkennung hat nicht geklappt. Bitte tippen Sie Ihre Frage.';
const MESSAGES = {
  'not-allowed': NOT_ALLOWED,
  'service-not-allowed': NOT_ALLOWED,
  'no-speech': 'Ich habe nichts gehört. Tippen Sie auf das Mikrofon und sprechen Sie noch einmal.',
  'audio-capture': 'Es wurde kein Mikrofon gefunden.',
  'network': 'Die Spracherkennung braucht eine Internetverbindung.',
  'aborted': ''
};

// onHeard: Zwischenstand, onDone: fertig gesprochen, onStatus: Hinweis für die Person
export function useSpeech({ onHeard, onDone, onStatus }) {
  const [listening, setListening] = useState(false);
  const active = useRef(null);

  function start() {
    let heard = '', error = '';
    const rec = new Recognition();
    rec.lang = 'de-DE';
    rec.interimResults = true;
    rec.onstart = () => {
      setListening(true);
      onStatus('🎤 Ich höre zu … Sprechen Sie jetzt. Zum Beenden tippen Sie noch einmal auf das Mikrofon.');
    };
    rec.onresult = (e) => {
      const text = Array.from(e.results, (r) => r[0].transcript).join('');
      if (text.trim()) { heard = text; onHeard(text); }
    };
    rec.onerror = (e) => { error = e.error || 'unknown'; };
    rec.onend = () => {
      active.current = null;
      setListening(false);
      if (!error && !heard) error = 'no-speech';
      onStatus(error ? MESSAGES[error] ?? FAILED : '');
      if (!error) onDone(heard);
    };
    active.current = rec;
    try { rec.start(); } catch (e) { active.current = null; onStatus(FAILED); }
  }
  return {
    supported: !!Recognition,
    listening,
    start,
    stop: () => active.current?.stop(),
    abort: () => active.current?.abort()
  };
}
