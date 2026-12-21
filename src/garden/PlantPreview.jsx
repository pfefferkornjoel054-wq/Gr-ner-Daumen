// Zeichnung der Pflanze, während man den Namen eintippt
import { useEffect } from 'preact/hooks';
import { tr } from '../i18n.js';
import { useGardenData } from '../legacy.js';
import { plantPicture, refineLook } from './looks.js';

export function PlantPreview({ name, pot = false, hint }) {
  useGardenData(); // neu zeichnen, wenn die KI das Aussehen verfeinert hat
  useEffect(() => {
    if (!name) return undefined;
    const timer = setTimeout(() => refineLook(name), 700); // erst fragen, wenn fertig getippt ist
    return () => clearTimeout(timer);
  }, [name]);
  return name
    ? <div class="gpl-stage" key="plant" dangerouslySetInnerHTML={{ __html: plantPicture(name, pot) }} />
    : <div class="gpl-stage" key="empty">{hint && <p class="note" {...tr(hint)} />}</div>;
}
