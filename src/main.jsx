// Einstieg in die neue Oberfläche. Bildschirme ziehen nach und nach aus index.html und den gh-*.js hierher um.
// Nach Änderungen: npm run bundle (schreibt app/gh-app.js und app/gh-app.css)
import { render } from 'preact';
import { provideScreen, toast } from './legacy.js';
import { Chat } from './chat/Chat.jsx';
import { Gallery } from './gallery/Gallery.jsx';
import { openAddPlant } from './garden/AddPlant.jsx';
import { ensureCarePlans, makeCarePlan } from './garden/carePlan.js';
import { renewCarePlans } from './garden/renewPlans.js';
import { Garden, saveView } from './garden/Garden.jsx';
import { plantPicture } from './garden/looks.js';
import { Home } from './home/Home.jsx';
import { Plan } from './plan/Plan.jsx';
import { justDeleted } from './settings/deleteAll.js';
import { PlaceInput } from './settings/PlaceInput.jsx';
import { Settings } from './settings/Settings.jsx';
import { startWeather } from './weather/forecast.js';
import { ShoppingList } from './shop/ShoppingList.jsx';

provideScreen('chat', 'ask-s');
provideScreen('einkauf', 'shop-s');
provideScreen('woche', 'woche-s');
provideScreen('galerie', 'gal-s');
provideScreen('garten', 'garten-s');
// Der Plan direkt, z. B. von der Startseite
window.GH_GO.karte = () => { saveView('garten'); window.GH_GO.garten(); };
// Für Foto-Check (index.html) und Einführung (gh-simple.js)
window.GH_CAREPLAN = (plant) => makeCarePlan(plant, { report: true });
window.GH_ADD_PLANT = openAddPlant;
window.GH_PLANT_SVG = plantPicture;

// Ortseingabe für die Fragen nach der Anmeldung (gh-account.js)
window.regSel = (value, onPick) => {
  const box = document.createElement('div');
  render(<PlaceInput value={value} onPick={onPick} />, box);
  return box;
};

render(<Home />, document.getElementById('home'));
render(<ShoppingList />, document.getElementById('shop-s'));
render(<Chat />, document.getElementById('ask-s'));
render(<Plan />, document.getElementById('woche-s'));
render(<Gallery />, document.getElementById('gal-s'));
render(<Garden />, document.getElementById('garten-s'));
render(<Settings />, document.getElementById('set-s'));
// Neue Pflanzen, auch aus Chat und Abgleich, bekommen von selbst einen Pflegeplan
window.addEventListener('gh-change', ensureCarePlans);
ensureCarePlans();
// Nach vier Wochen folgt der nächste Pflegeplan
window.addEventListener('gh-change', renewCarePlans);
renewCarePlans();
startWeather();
if (justDeleted()) toast('Alle Daten gelöscht ✔');
