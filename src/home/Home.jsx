// Startseite: Begrüßung, Tipp der Woche und Kacheln
import { openAddPlant } from '../garden/AddPlant.jsx';
import { go, icon, plants, settings, shopping, useGardenData, zoom } from '../legacy.js';
import { tr } from '../i18n.js';
import { Branch } from './Branch.jsx';
import { SEASON_TIPS, season } from './season.js';
import { WeatherCard } from '../weather/WeatherCard.jsx';
import { WeekTile } from './WeekTile.jsx';
import './home.css';

function greeting(hour, name) {
  const hello = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend';
  return hello + (name ? ', ' + name : '') + '!';
}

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
  const { name, hero } = settings();
  const time = season(now);
  const toBuy = shopping().filter((item) => !item.done).length;

  return (
    <>
      <div class={'hero gh-hero2 s-' + time}>
        <h1 {...tr(greeting(now.getHours(), name))} />
        <p translate={false}>{now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </div>
      <WeatherCard />
      {!!hero && (
        <div class="gh-ktip">
          <small {...tr('Tipp der Woche')} />
          <div class="gh-ktext" {...tr(SEASON_TIPS[time])} />
          <Branch season={time} />
        </div>
      )}
      <div class="grid gh-kgrid">
        <Tile as="label" class="t1" for="foto" icon="camera" title="Foto machen" sub="Pflanze prüfen lassen" />
        <Tile class="t5 gh-shop" icon="list" title="Einkaufszettel" sub={toBuy ? toBuy + ' offen' : 'Was fehlt noch?'} onClick={() => go('einkauf')} />
        <WeekTile />
        <Tile class="t6 gh-plan" icon="map" title="Gartenplan" sub="Garten und Wohnung" onClick={() => go('karte')} />
      </div>
      {!plants().length && <FirstPlant />}
      <p class="note" {...tr('Die KI kann sich irren. Fragen Sie im Zweifel im Gartencenter nach.')} />
      <p class="note gh-zoom">
        <span {...tr('Schriftgröße')} />{'  '}
        <button class="small alt" onClick={() => zoom(-0.1)}>A−</button>
        <button class="small alt" onClick={() => zoom(0.1)}>A+</button>
      </p>
    </>
  );
}
