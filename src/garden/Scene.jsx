// Zeichnet den Plan. Gezeichnet wird in Metern, der Browser vergrößert auf den Bildschirm.
import { tr } from '../i18n.js';
import { isFlat, isUpright } from './catalog.js';
import { lookOf } from './looks.js';
import { objectArt } from './objectArt.js';
import { plantSprite } from './plantArt.js';
import { plantById } from './plants.js';
import { hash } from './random.js';
import { plainName, roomKind } from './rooms.js';

const FLOOR = { kueche: '#e8e4dc', bad: '#dfe9ec', wohn: '#d8c3a5', schlaf: '#d8c3a5', buero: '#d8c3a5', kinder: '#d8c3a5', ess: '#d8c3a5', flur: '#e2ddd3', '': '#e4dccd' };

const PATTERNS =
  '<pattern id="ghGrass" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#8fbf6e"/><path d="M.1 .3l.03-.1M.5 .7l.03-.12M.8 .2l-.03-.1M.3 .9l.02-.1M.65 .45l.03-.1" stroke="#7aae5c" stroke-width=".03"/></pattern>' +
  '<pattern id="ghSoil" width=".5" height=".5" patternUnits="userSpaceOnUse"><rect width=".5" height=".5" fill="#6b4a32"/><circle cx=".1" cy=".15" r=".03" fill="#5a3d28"/><circle cx=".35" cy=".3" r=".035" fill="#7d5a3e"/><circle cx=".2" cy=".42" r=".025" fill="#5a3d28"/></pattern>' +
  '<pattern id="ghTile" width=".4" height=".4" patternUnits="userSpaceOnUse"><path d="M.4 0V.4H0" fill="none" stroke="rgba(0,0,0,.08)" stroke-width=".02"/></pattern>' +
  '<pattern id="ghWood" width="1.2" height=".2" patternUnits="userSpaceOnUse"><path d="M0 .2H1.2M.6 0V.2" stroke="rgba(90,60,30,.15)" stroke-width=".02"/></pattern>';

const steps = (from, to, by = 1) => Array.from({ length: Math.max(0, Math.ceil((to - from) / by)) }, (_, i) => from + i * by);

function Ground({ scene, W, H }) {
  if (scene === 'out') {
    return (
      <>
        <rect width={W} height={H} fill="url(#ghGrass)" />
        {steps(0, W, 2).map((x) => <rect key={x} x={x} width="1" height={H} fill="rgba(255,255,255,.07)" />)}
      </>
    );
  }
  const lines = steps(1, W).map((x) => `M${x} 0V${H}`).join('') + steps(1, H).map((y) => `M0 ${y}H${W}`).join('');
  return (
    <>
      <rect width={W} height={H} fill="#f1efe9" />
      <path d={lines} stroke="rgba(0,0,0,.05)" stroke-width=".02" />
    </>
  );
}

function Bed({ item: { w, h, hoch } }) {
  const edge = hoch ? 0.16 : 0.1;
  return (
    <>
      <rect width={w} height={h} rx=".12" fill={hoch ? '#7a5a3c' : '#8a6a4a'} />
      <rect x={edge} y={edge} width={w - 2 * edge} height={h - 2 * edge} rx=".06" fill="url(#ghSoil)" />
    </>
  );
}

function Room({ item: { w, h, name } }) {
  const kind = roomKind(name);
  return (
    <>
      <rect width={w} height={h} fill={FLOOR[kind]} />
      <rect width={w} height={h} fill={kind === 'kueche' || kind === 'bad' ? 'url(#ghTile)' : 'url(#ghWood)'} />
      <rect width={w} height={h} fill="none" stroke="#2b2f2c" stroke-width=".14" />
    </>
  );
}

function Plant({ item: { id, pid, w, h }, pot, grow }) {
  const sprite = plantSprite(lookOf(plantById(pid).name), hash(id), pot, grow);
  return (
    <>
      <ellipse cx={w / 2} cy={h * 0.97} rx={w * 0.3} ry={w * 0.07} fill="rgba(20,40,20,.2)" />
      <svg x="0" y="0" width={w} height={h} viewBox="0 0 100 100" overflow="visible" dangerouslySetInnerHTML={{ __html: sprite }} />
    </>
  );
}

function Thing({ item: { id, k, w, h, r = 0 } }) {
  const [dw, dh] = r % 180 ? [h, w] : [w, h]; // Maße vor dem Drehen
  return (
    <>
      {!isUpright(k) && <rect width={w} height={h} fill="transparent" />}
      <g transform={`translate(${w / 2} ${h / 2}) rotate(${r}) translate(${-dw / 2} ${-dh / 2})`} dangerouslySetInnerHTML={{ __html: objectArt(k, dw, dh, hash(id)) }} />
    </>
  );
}

// Der Name bleibt am Bildschirm immer gleich groß und wird gekürzt, wenn er neben dem nächsten Beet keinen Platz hat
function Label({ item, fontSize, whole }) {
  const { children: full, translate } = tr(plainName(item.name));
  const room = whole ? 30 : Math.min(30, Math.floor((item.w + (item.t === 'bed' ? 0.5 : 0)) / (fontSize * 0.6) - 1.3));
  if (room < 4 && full.length > room) return null; // zu klein, erst beim Vergrößern lesbar
  const text = full.length > room ? full.slice(0, room - 1) + '…' : full;
  const y = fontSize * (item.t === 'bed' && item.y > fontSize * 1.9 ? -1.7 : 0.28); // Beete: darüber, wenn Platz ist
  return (
    <g class="gpl-lab" translate={translate === false ? 'no' : undefined}>
      <rect y={y} width={text.length * fontSize * 0.6 + fontSize * 0.84} height={fontSize * 1.47} rx={fontSize * 0.73} fill="rgba(255,255,255,.92)" />
      <text x={fontSize * 0.42} y={y + fontSize * 1.07} font-size={fontSize}>{text}</text>
    </g>
  );
}

const Selection = ({ w, h, handle }) => (
  <>
    <rect class="gpl-selbox" x="-.06" y="-.06" width={w + 0.12} height={h + 0.12} rx=".1" />
    <circle class="gpl-handle" cx={w} cy={h} r={handle} />
  </>
);

const DRAWINGS = { bed: Bed, room: Room, pl: Plant, obj: Thing, furn: Thing };

// Von unten nach oben: Räume, Flaches, Möbel, dann Wände und zuletzt alles Hohe, das Vordere vor dem Hinteren
function layer(item) {
  if (item.t === 'room') return 0;
  if (item.t === 'bed' || ((item.t === 'obj' || item.t === 'furn') && isFlat(item.k))) return 1;
  return item.t === 'furn' ? 2 : 3;
}
const byDepth = (a, b) => layer(a) - layer(b) || (layer(a) === 3 ? a.y + a.h - b.y - b.h : 0);

function Draft({ draft: { wall, x0, y0, x1, y1 } }) {
  if (wall) return <line class="gpl-wall draft" x1={x0} y1={y0} x2={x1} y2={y1} />;
  return <rect class="gpl-draft" x={Math.min(x0, x1)} y={Math.min(y0, y1)} width={Math.abs(x1 - x0)} height={Math.abs(y1 - y0)} />;
}

// grownId: Pflanze, die gerade gesetzt wurde und beim Erscheinen wächst
// view: sichtbarer Ausschnitt in Metern; screenWidth: Breite des Bildes in Pixeln
export function Scene({ scene, plan, view, selected, draft, grownId, screenWidth, ...handlers }) {
  const { W, H, walls = [] } = plan;
  const pixel = view.w / screenWidth; // ein Bildschirmpunkt in Metern
  const items = [...plan.items].sort(byDepth);
  const draw = (item) => {
    const Drawing = DRAWINGS[item.t];
    return (
      <g key={item.id} data-id={item.id} class={'gpl-it' + (item === selected ? ' sel' : '')} transform={`translate(${item.x} ${item.y})`}>
        <Drawing item={item} pot={scene === 'in'} grow={item.id === grownId} />
        {(item.t === 'bed' || item.t === 'room') && <Label item={item} fontSize={14 * pixel} whole={item === selected} />}
        {item === selected && <Selection w={item.w} h={item.h} handle={11 * pixel} />}
      </g>
    );
  };
  return (
    <svg class="gpl-svg" role="img" aria-label="Plan" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} {...handlers}>
      <defs dangerouslySetInnerHTML={{ __html: PATTERNS }} />
      <Ground scene={scene} W={W} H={H} />
      <g>{items.filter((item) => layer(item) < 3).map(draw)}</g>
      <g>{walls.map((wall, i) => <line key={i} class={'gpl-wall' + (wall === selected ? ' sel' : '')} x1={wall[0]} y1={wall[1]} x2={wall[2]} y2={wall[3]} />)}</g>
      <g>{items.filter((item) => layer(item) === 3).map(draw)}</g>
      {draft && <Draft draft={draft} />}
      {scene === 'out' && (
        <g class="gpl-fly" pointer-events="none">
          <path d="M0 0c-.12-.16-.3-.1-.24.06.05.1.2.06.24-.06zM0 0c.12-.16.3-.1.24.06-.05.1-.2.06-.24-.06z" fill="#f2c94c" />
        </g>
      )}
    </svg>
  );
}
