// Einstieg in die neue Oberfläche. Bildschirme ziehen nach und nach aus index.html und den gh-*.js hierher um.
// Nach Änderungen: npm run bundle (schreibt app/gh-app.js und app/gh-app.css)
import { render } from 'preact';
import { provideScreen } from './legacy.js';
import { Chat } from './chat/Chat.jsx';
import { Home } from './home/Home.jsx';
import { ShoppingList } from './shop/ShoppingList.jsx';

provideScreen('chat', 'ask-s');
provideScreen('einkauf', 'shop-s');

render(<Home />, document.getElementById('home'));
render(<ShoppingList />, document.getElementById('shop-s'));
render(<Chat />, document.getElementById('ask-s'));
