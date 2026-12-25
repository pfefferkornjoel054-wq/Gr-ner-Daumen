// Fotos einer Pflanze: Vorher und Nachher, Zeitraffer und alle Bilder, das neueste zuerst
import { useEffect, useRef, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { DAY } from '../tasks.js';
import { ConfirmButton } from '../ui/ConfirmButton.jsx';
import { photosOf, removePhoto, takePhoto } from './photos.js';

const dateOf = (photo) => new Date(photo.d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const FrameDate = ({ photo }) => <span translate={false}>{dateOf(photo)}</span>;

function BeforeAfter({ first, last }) {
  const [split, setSplit] = useState(50);
  return (
    <div class="card">
      <b {...tr('↔ Vorher und Nachher')} />
      <div class="compare">
        <img src={first.img} alt="Vorher" />
        <img src={last.img} alt="Nachher" style={{ clipPath: `inset(0 0 0 ${split}%)` }} />
      </div>
      <input type="range" min="0" max="100" value={split} aria-label="Vorher und Nachher vergleichen" onInput={(e) => setSplit(e.currentTarget.value)} />
      <div class="note">
        ◀ <span {...tr('Vorher:')} /> <FrameDate photo={first} /> · <span {...tr('Nachher:')} /> <FrameDate photo={last} /> ▶
      </div>
    </div>
  );
}

// Spielt alle Fotos zweimal ab und endet wieder beim ersten
function TimeLapse({ photos }) {
  const [step, setStep] = useState(-1); // -1: noch nicht gestartet
  const timer = useRef(0);
  const stop = () => clearInterval(timer.current);
  useEffect(() => stop, []);
  function play() {
    stop();
    let next = 0;
    setStep(0);
    timer.current = setInterval(() => {
      setStep(++next);
      if (next >= photos.length * 2) stop();
    }, 1000);
  }
  const photo = step < 0 ? null : photos[step % photos.length];
  return (
    <>
      <button class="alt" onClick={play} {...tr('▶ Zeitraffer abspielen')} />
      {photo && <img class="frame" src={photo.img} alt="Zeitraffer" />}
      <div class="note">
        {photo && <><span {...tr('Tag ' + Math.round((photo.d - photos[0].d) / DAY))} /> · <FrameDate photo={photo} /></>}
      </div>
    </>
  );
}

function PhotoCard({ photo, index, onRemove }) {
  return (
    <div class="card">
      <img class="photo" src={photo.img} alt={dateOf(photo)} />
      <b><span {...tr(index ? '📸 Kontrolle ' + index : '🌱 Start')} /> · <FrameDate photo={photo} /></b>
      <div {...tr(photo.note || '')} />
      <ConfirmButton class="small alt remove" text="Foto entfernen" ask="Wirklich entfernen?" action={onRemove} />
    </div>
  );
}

export function Photos({ plant }) {
  const [busy, setBusy] = useState(false);
  const photos = photosOf(plant);
  async function add() {
    await takePhoto(plant, () => setBusy(true));
    setBusy(false);
  }
  return (
    <>
      <button disabled={busy} onClick={add} {...tr(busy ? 'Ich speichere und vergleiche …' : '📷 Neues Foto von ' + plant.name)} />
      {!photos.length && <p class="sub" {...tr('Noch keine Fotos. Das erste Foto ist der Start Ihrer Wachstumsgeschichte.')} />}
      {photos.length > 1 && <BeforeAfter first={photos[0]} last={photos[photos.length - 1]} />}
      {photos.length > 1 && <TimeLapse photos={photos} />}
      {photos.map((photo, i) => <PhotoCard key={photo.d} photo={photo} index={i} onRemove={() => removePhoto(plant, i)} />).reverse()}
    </>
  );
}
