// Startseite: Wetter, Tipp des Tages, die eigenen Pflanzen mit ihren Aufgaben und Kacheln.
// Die Überschrift („Klaus’ Garten“) steht in der oberen Leiste, siehe gh-design.js
import { openAddPlant } from '../garden/AddPlant.jsx';
import { go, icon, ownTasks, plants, settings, shopping, useGardenData, zoom } from '../legacy.js';
import { tr } from '../i18n.js';
import { Branch } from './Branch.jsx';
import { season, tipOfTheDay } from './season.js';
import { WeatherCard } from '../weather/WeatherCard.jsx';
import { Plants } from './Plants.jsx';
import './home.css';

function Tile({ as: Tag = 'button', class: cls, icon: name, title, sub, ...rest }) {
  return (
    <Tag class={'tile ' + cls} {...rest}>
      <span class="em" dangerouslySetInnerHTML={{ __html: icon(name) }} />
      <span {...tr(title)} />
      <small {...tr(sub)} />
    </Tag>
  );
}

function FirstPlant() {
  return (
    <div class="card gh-first">
      <div class="gpl-thd"><h3 {...tr('Diese Woche')} /><span class="note" {...tr('Alles erledigt')} /></div>
      <p class="note" {...tr('Legen Sie Ihre erste Pflanze an, dann erscheinen hier die Aufgaben.')} />
      <button type="button" onClick={openAddPlant} {...tr('+ Erste Pflanze hinzufügen')} />
    </div>
  );
}

export function Home() {
  useGardenData();
  const now = new Date();
  const { hero } = settings();
  const time = season(now);
  const toBuy = shopping().filter((item) => !item.done).length;

  return (
    <>
      <WeatherCard />
      {!!hero && (
        <div class={'gh-ktip s-' + time}>
          <small {...tr('Tipp des Tages')} />
          <div class="gh-ktext" {...tr(tipOfTheDay(now))} />
          <Branch season={time} />
        </div>
      )}
      {plants().length > 0 || ownTasks().length > 0 ? <Plants /> : null}
      {!plants().length && <FirstPlant />}
      <div class="grid gh-kgrid">
        <Tile as="label" class="t1" for="foto" icon="camera" title="Foto machen" sub="Pflanze prüfen" />
        <Tile class="t5 gh-shop" icon="list" title="Einkauf" sub={toBuy ? toBuy + ' offen' : 'Was fehlt noch?'} onClick={() => go('einkauf')} />
        <Tile class="t6 gh-plan" icon="map" title="Gartenplan" sub="Garten und Wohnung" onClick={() => go('karte')} />
      </div>
      <p class="note" {...tr('Die KI kann sich irren. Fragen Sie im Zweifel im Gartencenter nach.')} />
      <p class="note gh-zoom">
        <span {...tr('Schriftgröße')} />{'  '}
        <button class="small alt" onClick={() => zoom(-0.1)}>A−</button>
        <button class="small alt" onClick={() => zoom(0.1)}>A+</button>
      </p>
    </>
  );
}
