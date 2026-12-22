// Pflanzen, die noch nicht im Plan stehen
import { tr } from '../i18n.js';
import { keyOf } from '../ui/keyOf.js';
import { unplacedPlants } from './areas.js';
import { lookOf } from './looks.js';
import { plantArt } from './plantArt.js';
import { hash } from './random.js';

export function Tray({ scene, onPick }) {
  const waiting = unplacedPlants(scene).slice(0, 20);
  if (!waiting.length) return null;
  return (
    <div class="gpl-tray">
      <div class="note" {...tr('Noch nicht im Plan – antippen und platzieren:')} />
      <div class="gpl-chips">
        {waiting.map((plant) => (
          <button key={keyOf(plant)} type="button" class="gpl-chip" onClick={() => onPick(plant)}>
            <svg viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: plantArt(lookOf(plant.name), hash(plant.name), scene === 'in') }} />
            <span {...tr(plant.name)} />
          </button>
        ))}
      </div>
    </div>
  );
}
