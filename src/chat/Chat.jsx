// Chat: Fragen an den Gartenhelfer, mit Verlauf und Spracheingabe
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'preact/hooks';
import { askAI, go, onShow, speak } from '../legacy.js';
import { tr } from '../i18n.js';
import { useConfirm } from '../ui/useConfirm.js';
import { enter, hasActions } from './enter.js';
import { systemPrompt } from './prompt.js';
import { currentOrNew, removeChat, saveChats, store } from './store.js';
import { useSpeech } from './useSpeech.js';
import './chat.css';

const EXAMPLES = ['Warum werden Tomatenblätter gelb?', 'Wann schneide ich Rosen?', 'Was hilft gegen Schnecken?', 'Was tun bei Frost?'];
const MAX_INPUT_HEIGHT = 140;

const hush = () => window.speechSynthesis?.cancel();
const stripMarkdown = (t) => String(t || '').replace(/\*\*|__/g, '').replace(/^#+\s*/gm, '').replace(/^\s*[-*•]\s+/gm, '• ').trim();

// Die letzten Nachrichten als Verlauf für die KI, ohne die aktuelle Frage; muss mit einer Frage beginnen
function historyFor(chat) {
  const past = chat.m.filter((x) => x.r !== 'n').slice(0, -1).slice(-8)
    .map((x) => ({ role: x.r === 'u' ? 'user' : 'assistant', content: x.t }));
  while (past.length && past[0].role !== 'user') past.shift();
  return past;
}

async function ask(chat, text) {
  const reply = await askAI(text, { modelTier: 'quick', maxTokens: 1100, raw: true, history: historyFor(chat), system: systemPrompt(), actions: true });
  const answer = stripMarkdown(reply.text);
  if (!answer && !hasActions(reply.actions)) throw new Error('Leere Antwort');
  return { answer, cut: !!reply.truncated, actions: reply.actions };
}

const AltButton = ({ text, onClick }) => <button class="alt" onClick={onClick} {...tr(text)} />;

function Bubble({ message: { r, t, ui } }) {
  return <div class={'cb ' + r} {...(ui ? tr(t) : { children: t, translate: false })} />;
}

function EnteredNote({ message, redraw }) {
  function undo() {
    message.undo();
    Object.assign(message, { undo: null, go: false, shop: false, t: '↩ Rückgängig gemacht.' });
    saveChats();
    redraw();
  }
  return (
    <div class="cb n">
      {message.t.split('\n').map((line, i) => <div key={i} {...tr(line)} />)}
      {(message.undo || message.go || message.shop) && (
        <div class="cact">
          {message.undo && <AltButton text="↩ Rückgängig" onClick={undo} />}
          {message.go && <AltButton text="🌱 Mein Garten" onClick={() => go('garten')} />}
          {message.shop && <AltButton text="🛒 Einkaufsliste" onClick={() => go('einkauf')} />}
        </div>
      )}
    </div>
  );
}

function Welcome({ send }) {
  return (
    <>
      <div class="cb a" {...tr('Guten Tag! Fragen Sie mich alles rund um Ihren Garten. Sie können tippen oder auf das Mikrofon tippen und sprechen.')} />
      <div class="cact">
        {EXAMPLES.map((text) => <AltButton key={text} text={text} onClick={() => send(tr(text).children)} />)}
      </div>
    </>
  );
}

function AnswerActions({ answer, send }) {
  function read() {
    if (window.speechSynthesis?.speaking) hush();
    else speak(answer.t);
  }
  return (
    <div class="cact">
      <AltButton text="🔊 Vorlesen" onClick={read} />
      <AltButton text="➕ Mehr Details" onClick={() => send('Bitte erkläre das etwas ausführlicher, mit konkreten Schritten.', { ui: true })} />
      {answer.cut && <AltButton text="⏩ Weiter" onClick={() => send('Bitte schreibe deine letzte Antwort zu Ende.', { ui: true })} />}
    </div>
  );
}

function Messages({ chat, send, redraw }) {
  const messages = chat ? chat.m : [];
  const last = messages.filter((x) => x.r !== 'n').pop();
  return (
    <div id="cbox">
      {!messages.length && <Welcome send={send} />}
      <p class="note" {...tr('Hier antwortet eine KI. Sie kann sich irren.')} />
      {messages.map((x, i) => (x.r === 'n' ? <EnteredNote key={i} message={x} redraw={redraw} /> : <Bubble key={i} message={x} />))}
      {store.busy === chat && chat && <div class="cb a dots"><i /><i /><i /></div>}
      {last && last.r === 'a' && <AnswerActions answer={last} send={send} />}
    </div>
  );
}

function PastChat({ chat, open, redraw }) {
  const [asking, onDelete] = useConfirm(() => { removeChat(chat); saveChats(); redraw(); }, 4000);
  const questions = chat.m.filter((x) => x.r === 'u').length;
  return (
    <div class="card">
      <b translate={false}>{chat.title}</b>
      <div class="note">
        <span translate={false}>{new Date(chat.t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })} · </span>
        <span {...tr(questions + (questions === 1 ? ' Frage' : ' Fragen'))} />
      </div>
      <button class="small" onClick={open} {...tr('Öffnen')} />
      <button class="small alt" style={{ borderColor: asking ? '#c92a2a' : '' }} onClick={onDelete} {...tr(asking ? 'Wirklich löschen?' : 'Löschen')} />
    </div>
  );
}

function History({ openChat, redraw }) {
  return (
    <div id="cbox">
      <h2 {...tr('Frühere Chats')} />
      {!store.chats.length && <p class="sub" {...tr('Noch keine Chats. Stellen Sie Ihre erste Frage.')} />}
      {store.chats.map((chat) => <PastChat key={chat.id} chat={chat} open={() => openChat(chat)} redraw={redraw} />)}
    </div>
  );
}

export function Chat() {
  const [, redraw] = useReducer((n) => n + 1, 0);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const input = useRef(null);
  const speech = useSpeech({ onHeard: setText, onDone: (heard) => send(heard, { spoken: true }), onStatus: setStatus });
  const chat = store.current;
  const chatting = store.view === 'chat';

  function scrollDown() {
    setTimeout(() => {
      if (input.current?.offsetParent) window.scrollTo(0, document.documentElement.scrollHeight);
    }, 30);
  }
  useEffect(scrollDown, [chatting, chat, chat?.m.length, store.busy]);
  useEffect(() => onShow((screen) => {
    if (screen !== 'ask-s') { speech.abort(); return; }
    store.view = 'chat';
    redraw();
    scrollDown();
  }), []);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    field.style.height = 'auto';
    if (field.scrollHeight) field.style.height = Math.min(field.scrollHeight, MAX_INPUT_HEIGHT) + 'px';
  }, [text, chatting]);

  function openChat(next) {
    store.current = next;
    store.view = 'chat';
    redraw();
  }
  function newChat() {
    openChat(null);
    setTimeout(() => input.current?.focus());
  }
  function showHistory() {
    store.view = 'history';
    setStatus('');
    redraw();
  }

  // ui: der Text stammt von einem Knopf der App, spoken: gesprochene Fragen werden vorgelesen beantwortet
  async function send(question, { ui = false, spoken = false } = {}) {
    question = question.trim();
    if (!question || store.busy) return;
    hush();
    speech.abort();
    const target = currentOrNew(question);
    target.m.push({ r: 'u', t: question, ui: ui ? 1 : 0 });
    store.busy = target;
    setText('');
    setStatus('');
    redraw();
    const visible = () => store.current === target && store.view === 'chat';
    try {
      const { answer, cut, actions } = await ask(target, question);
      const note = enter(actions);
      // Ohne eigenen Text der KI nur dann „eingetragen“ sagen, wenn wirklich etwas dazugekommen ist
      const said = answer || (note?.undo ? 'Ich habe das für Sie eingetragen.' : 'Das ist schon eingetragen.');
      target.m.push({ r: 'a', t: said, cut });
      if (note) target.m.push(note);
      target.t = Date.now();
      saveChats();
      if (spoken && visible()) speak(said);
    } catch (e) {
      const wasVisible = visible();
      target.m.pop();
      if (!target.m.length) removeChat(target);
      if (wasVisible) {
        setText((typed) => typed || question);
        setStatus(e.limit ? e.message : 'Das hat nicht geklappt. Bitte prüfen Sie Ihr Internet. Ihre Frage steht wieder im Feld, tippen Sie auf ➤.');
      }
    }
    store.busy = false;
    redraw();
  }

  function onMic() {
    if (speech.listening) { speech.stop(); return; }
    if (store.busy) return;
    hush();
    speech.start();
  }
  function onKeyDown(e) {
    if (e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    send(text);
  }

  return (
    <>
      <div class="cbar">
        <AltButton text="➕ Neuer Chat" onClick={newChat} />
        <AltButton text="🕘 Verlauf" onClick={showHistory} />
      </div>
      {chatting ? <Messages chat={chat} send={send} redraw={redraw} /> : <History openChat={openChat} redraw={redraw} />}
      <div id="cstat" class="note" aria-live="polite" {...tr(status)} />
      {chatting && (
        <div id="ccomp">
          <textarea ref={input} id="cq" rows={1} placeholder="Frage eingeben …" enterkeyhint="send" value={text}
            onInput={(e) => setText(e.currentTarget.value)} onKeyDown={onKeyDown} />
          {speech.supported && <button id="cMic" class={'alt' + (speech.listening ? ' on' : '')} aria-label="Sprechen" onClick={onMic}>🎤</button>}
          <button id="cSend" aria-label="Senden" disabled={!!store.busy} onClick={() => send(text)}>➤</button>
        </div>
      )}
    </>
  );
}
