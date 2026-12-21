// Einstieg in die neue Oberfläche. Bildschirme ziehen nach und nach aus index.html und den gh-*.js hierher um.
// Nach Änderungen: npm run bundle (schreibt app/gh-app.js und app/gh-app.css)
import { render } from 'preact';
import { provideScreen, toast } from './legacy.js';
import { Chat } from './chat/Chat.jsx';
import { Gallery } from './gallery/Gallery.jsx';
import { takePhoto } from './gallery/photos.js';
import { Home } from './home/Home.jsx';
import { Plan } from './plan/Plan.jsx';
import { justDeleted } from './settings/deleteAll.js';
import { PlaceInput } from './settings/PlaceInput.jsx';
import { Settings } from './settings/Settings.jsx';
import { ShoppingList } from './shop/ShoppingList.jsx';

provideScreen('chat', 'ask-s');
provideScreen('einkauf', 'shop-s');
provideScreen('woche', 'woche-s');
provideScreen('galerie', 'gal-s');
// „Kontrollfoto“ auf der alten Garten-Seite
window.kontroll = (plant, button) => takePhoto(plant, () => { button.textContent = 'Ich speichere und vergleiche …'; });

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
render(<Settings />, document.getElementById('set-s'));
if (justDeleted()) toast('Alle Daten gelöscht ✔');
