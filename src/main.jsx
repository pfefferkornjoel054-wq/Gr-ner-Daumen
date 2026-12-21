// Einstieg in die neue Oberfläche. Bildschirme ziehen nach und nach aus index.html und den gh-*.js hierher um.
// Nach Änderungen: npm run bundle (schreibt app/gh-app.js und app/gh-app.css)
import { render } from 'preact';
import { go, provide, provideScreen } from './legacy.js';
import { Home } from './home/Home.jsx';
import { ShoppingList } from './shop/ShoppingList.jsx';
import { addItem } from './shop/items.js';

provideScreen('einkauf', 'shop-s');
// Der Chat schreibt Sachen auf den Zettel und öffnet ihn
provide('GH_SHOP', { add: addItem, open: () => go('einkauf') });

render(<Home />, document.getElementById('home'));
render(<ShoppingList />, document.getElementById('shop-s'));
