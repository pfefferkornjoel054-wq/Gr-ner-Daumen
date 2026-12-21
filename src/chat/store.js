// Gespeicherte Chats. Chat: { id, t: Zeit, title, m: Nachrichten }
// Nachricht: { r: 'u' Mensch | 'a' Antwort | 'n' Hinweis "Eingetragen", t: Text, ui: Text stammt aus der App, cut: abgeschnitten }
const MAX_CHATS = 20;

function load() {
  try {
    const { chats } = JSON.parse(localStorage.getItem('gchat'));
    return Array.isArray(chats) ? chats : [];
  } catch (e) { return []; }
}

export const store = { chats: load(), current: null, view: 'chat', busy: false };

export function saveChats() {
  store.chats = store.chats.slice(0, MAX_CHATS);
  try { localStorage.setItem('gchat', JSON.stringify({ chats: store.chats })); } catch (e) { /* Speicher voll: gh-storage.js warnt */ }
}

export function currentOrNew(title) {
  if (!store.current) {
    store.current = { id: Date.now(), t: Date.now(), title: title.slice(0, 50), m: [] };
    store.chats.unshift(store.current);
  }
  return store.current;
}

export function removeChat(chat) {
  store.chats = store.chats.filter((c) => c !== chat);
  if (store.current === chat) store.current = null;
}
