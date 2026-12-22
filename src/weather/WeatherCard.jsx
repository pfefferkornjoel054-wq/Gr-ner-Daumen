// Wetter auf der Startseite: drei Tage und was sie für den Garten bedeuten
import { plants, settings } from '../legacy.js';
import { tr } from '../i18n.js';
import { atNoon } from '../tasks.js';
import { weatherAdvice } from './advice.js';
import { forecast, weatherPlace } from './forecast.js';
import './weather.css';

const openSettings = () => window.show('set-s');
const degrees = (n) => `${Math.round(n) || 0}°`.replace('-', '−'); // || 0: kein „-0“
const NAMES = ['Heute', 'Morgen'];

function PlaceLink({ text, button }) {
  return (
    <div class="card gh-weather">
      <p class="note" {...tr(text)} />
      <button type="button" class="alt small" onClick={openSettings} {...tr(button)} />
    </div>
  );
}

export function WeatherCard() {
  if (!settings().reg) return plants().length ? <PlaceLink text="Wo liegt Ihr Garten? Dann warne ich Sie vor Frost und Hitze, und bei Regen müssen Sie nicht gießen." button="Ort eintragen" /> : null;
  const { place, region, unknown } = weatherPlace();
  if (unknown) return <PlaceLink text="Für Ihren Ort finde ich kein Wetter. Bitte wählen Sie einen Ort aus den Vorschlägen." button="Ort ändern" />;
  const days = forecast().slice(0, 3);
  if (!days.length) return null;
  return (
    <section class="card gh-weather">
      <h3><span {...tr('Wetter')} /> <span translate={false}>{place}</span></h3>
      <div class="days">
        {days.map((x, i) => (
          <div key={x.day}>
            <b {...(NAMES[i] ? tr(NAMES[i]) : { children: atNoon(x.day).toLocaleDateString('de-DE', { weekday: 'short' }), translate: false })} />
            <span translate={false}>{degrees(x.min)} / {degrees(x.max)}</span>
            <small translate={false}>💧 {Math.round(x.rain)} mm</small>
          </div>
        ))}
      </div>
      {weatherAdvice().map(([sign, text]) => <p key={text} class="advice"><span aria-hidden="true">{sign}</span><span {...tr(text)} /></p>)}
      {region && <p class="note" {...tr('Genauer wird es, wenn Sie statt der Region Ihren Ort eintragen.')} />}
      <p class="source"><span {...tr('Wetterdaten:')} /> <a href="https://www.met.no/en" target="_blank" rel="noopener" translate={false}>MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" translate={false}>CC BY 4.0</a>)</p>
    </section>
  );
}
