// „So geht’s“: Knopf bei jeder Aufgabe, öffnet die Anleitung dazu
import { useEffect, useRef, useState } from 'preact/hooks';
import { openSheet } from '../garden/Sheet.jsx';
import { tr } from '../i18n.js';
import { BEGINNER, fetchGuide, levelNow, savedGuide } from './guide.js';
import './howto.css';

const Own = ({ as: Tag = 'p', children, ...rest }) => <Tag translate={false} {...rest}>{children}</Tag>; // Text der KI, schon in der richtigen Sprache

function Guide({ guide: { time, tools, steps, mistakes, done } }) {
  return (
    <>
      {time && <p class="note"><span {...tr('⏱ Dauer:')} /> <Own as="span">{time}</Own></p>}
      {tools.length > 0 && <><h4 {...tr('Das brauchen Sie')} /><ul>{tools.map((x) => <Own as="li" key={x}>{x}</Own>)}</ul></>}
      <h4 {...tr('Schritt für Schritt')} />
      <ol>{steps.map((x) => <Own as="li" key={x}>{x}</Own>)}</ol>
      {mistakes.length > 0 && <><h4 {...tr('Darauf achten')} /><ul>{mistakes.map((x) => <Own as="li" key={x}>{x}</Own>)}</ul></>}
      {done && <><h4 {...tr('Geschafft, wenn …')} /><Own>{done}</Own></>}
    </>
  );
}

function HowTo({ task, plant }) {
  const [level, setLevel] = useState(levelNow);
  const [guide, setGuide] = useState(() => savedGuide(task, plant, level));
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);

  async function load(wanted) {
    setLevel(wanted);
    setFailed(false);
    const ready = savedGuide(task, plant, wanted);
    setGuide(ready);
    if (ready) return;
    try {
      const fresh = await fetchGuide(task, plant, wanted);
      if (alive.current) setGuide(fresh);
    } catch (e) {
      if (alive.current) setFailed(true);
    }
  }
  useEffect(() => { if (!guide) load(level); }, []);

  return (
    <div class="gh-howto">
      <p class="task" translate={false}>{task.t}{plant && <small>🌱 {plant.name}</small>}</p>
      {guide && <Guide guide={guide} />}
      {guide && level !== BEGINNER && <button type="button" class="alt" onClick={() => load(BEGINNER)} {...tr('Genauer erklären')} />}
      {guide && <p class="note" {...tr('Die KI kann sich irren. Fragen Sie im Zweifel im Gartencenter nach.')} />}
      {!guide && !failed && <p role="status" {...tr('Ich schreibe die Anleitung …')} />}
      {failed && <p role="alert" {...tr('Die Anleitung ist gerade nicht möglich. Bitte später noch einmal versuchen.')} />}
      {failed && <button type="button" onClick={() => load(level)} {...tr('Noch einmal versuchen')} />}
    </div>
  );
}

export function HowToButton({ task, plant }) {
  return <button type="button" class="alt small gh-how" onClick={(e) => { e.stopPropagation(); openSheet('So geht’s', HowTo, { task, plant }); }} {...tr('So geht’s')} />;
}
