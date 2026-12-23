// Garten- oder Wohnungsplan mit Bedienung: vergrößern, antippen, verschieben, Größe ziehen, zeichnen
import { useLayoutEffect, useReducer, useRef, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { toast, useGardenData } from '../legacy.js';
import { addArea, assignToArea, placePlant, syncMap } from './areas.js';
import { isBedKind, sizeOfKind } from './catalog.js';
import { clamp, contains, distanceToWall, overlaps, snap } from './geometry.js';
import { isArea, map, newId, saveMap } from './map.js';
import { askName } from './mapSheets.jsx';
import { BED_NAMES, ROOM_NAMES } from './names.js';
import { createPlant } from './plants.js';
import { Scene } from './Scene.jsx';
import { Toolbar } from './Toolbar.jsx';
import { Tray } from './Tray.jsx';
import { viewAround, visiblePart } from './view.js';

const HINTS = {
  place: () => 'Tippen Sie auf die Stelle, wo es hin soll.',
  wall: () => 'Mit dem Finger eine Wand ziehen.',
  area: (scene) => (scene === 'in' ? 'Ein Rechteck für den Raum ziehen.' : 'Ein Rechteck für das Beet ziehen.')
};

// Bildschirmbreite des Plans in Pixeln, danach richten sich Schrift und Pflanzengröße
function useWidth(box) {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const measure = () => { if (box.current.clientWidth) setWidth(box.current.clientWidth); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return width;
}

const TAP = 8; // so viele Pixel darf der Finger beim Tippen wackeln

// Bildschirmpunkt { x, y } in Meter im Plan
function toMeters(svg, { x, y }) {
  const p = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}
const centerOf = ({ x, y, w, h }) => ({ x: x + w / 2, y: y + h / 2 });
const middle = (points) => ({ x: points.reduce((sum, p) => sum + p.x, 0) / points.length, y: points.reduce((sum, p) => sum + p.y, 0) / points.length });
const spread = ([a, b]) => (b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 0);

function resize(item, drag, p, plan) {
  const dx = p.x - drag.x, dy = p.y - drag.y;
  if (item.t !== 'pl') {
    item.w = clamp(snap(drag.w + dx), 0.3, plan.W - item.x);
    item.h = clamp(snap(drag.h + dy), 0.2, plan.H - item.y);
    return;
  }
  // Pflanzen bleiben quadratisch und behalten ihren Fußpunkt
  const size = clamp(drag.w + dx, 0.4, 4);
  const center = item.x + item.w / 2, bottom = item.y + item.h;
  Object.assign(item, { x: center - size / 2, y: bottom - size, w: size, h: size });
}

// scene: out = Garten, in = Wohnung
export function PlanMap({ scene, onDetails }) {
  useGardenData();
  const [, redraw] = useReducer((n) => n + 1, 0);
  const box = useRef(null);
  const width = useWidth(box);
  const [selected, setSelected] = useState(null); // Eintrag oder Wand
  const [tool, setTool] = useState(null); // { type: place | wall | area }, bei place auch plant, name oder kind
  const [draft, setDraft] = useState(null); // was gerade gezeichnet wird
  const [grownId, setGrownId] = useState('');
  const [view, setView] = useState(null); // sichtbarer Ausschnitt, null = alles
  const drag = useRef(null);
  const pointers = useRef(new Map()); // Finger auf dem Plan und dem Bereich darunter
  const touchesPlan = useRef(false); // mindestens ein Finger liegt auf dem Plan
  const gesture = useRef(null); // Schieben oder Vergrößern des Ausschnitts, auch jedes Tippen
  if (width) syncMap(width);
  const plan = map[scene];
  const svgNode = () => box.current.querySelector('.gpl-svg');

  function changed() {
    saveMap();
    redraw();
  }

  function place(p) {
    setTool(null);
    if (tool.plant || tool.name) {
      const item = placePlant(scene, tool.plant || createPlant(tool.name), p, width);
      select(item);
      setGrownId(item.id);
      return;
    }
    const [w, h] = sizeOfKind(tool.kind);
    const spot = { x: clamp(snap(p.x - w / 2), 0, plan.W - w), y: clamp(snap(p.y - h / 2), 0, plan.H - h), w, h };
    if (isBedKind(tool.kind)) {
      askName('Wie heißt das Beet?', (name) => select(addArea(scene, name, { spot, raised: tool.kind === 'hochbeet' })), { chips: BED_NAMES });
      return;
    }
    const item = { id: newId(), t: scene === 'in' ? 'furn' : 'obj', k: tool.kind, ...spot, r: 0 };
    plan.items.push(item);
    select(item);
    changed();
  }

  function finishDrawing({ wall, x0, y0, x1, y1 }) {
    setDraft(null);
    if (wall) {
      if (Math.hypot(x1 - x0, y1 - y0) < 0.5) return;
      plan.walls.push([x0, y0, x1, y1]);
      changed();
      return;
    }
    const spot = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
    if (!spot.w && !spot.h) return;
    if (spot.w < 1 || spot.h < 1) { toast('Bitte etwas größer ziehen.'); return; }
    setTool(null);
    askName(scene === 'in' ? 'Wie heißt der Raum?' : 'Wie heißt das Beet?', (name) => select(addArea(scene, name, { spot })),
      { chips: scene === 'in' ? ROOM_NAMES : BED_NAMES });
  }

  // Entferntes ist nicht mehr gewählt
  const current = plan.items.includes(selected) || (plan.walls || []).includes(selected) ? selected : null;
  const part = visiblePart(plan, view);

  // Wählt aus; was außerhalb des Ausschnitts liegt, rückt ins Bild
  function select(item) {
    setSelected(item);
    if (item && !Array.isArray(item) && !overlaps(item, part)) setView(viewAround(plan, centerOf(item), part.w));
  }

  // Ein Finger schiebt den Ausschnitt, zwei Finger vergrößern und verkleinern ihn
  function startGesture(svg, tap) {
    const points = [...pointers.current.values()];
    gesture.current = { ...middle(points), at: toMeters(svg, middle(points)), distance: spread(points), w: part.w, tap };
  }
  function moveGesture(svg) {
    const g = gesture.current;
    const points = [...pointers.current.values()];
    const { x, y } = middle(points);
    if (g.tap && Math.hypot(x - g.x, y - g.y) < TAP) return;
    g.tap = false;
    const box = svg.getBoundingClientRect();
    const w = g.distance ? g.w * g.distance / spread(points) : g.w;
    setView(viewAround(plan, g.at, w, (x - box.left) / box.width, (y - box.top) / box.height));
  }
  function tapped({ at, item }) {
    if (tool) place(at);
    else if (!item || item !== current) select(item || (scene === 'in' && plan.walls.find((wall) => distanceToWall(at, wall) < 0.3)) || null);
  }
  // Der zweite Finger macht aus dem Verschieben oder Zeichnen ein Vergrößern
  function undoDrag() {
    for (const [item, before] of drag.current ? drag.current.before : []) Object.assign(item, before);
    drag.current = null;
    setDraft(null);
  }

  function onPointerDown(e) {
    if (e.button > 0) return;
    if (e.isPrimary) { // erster Finger: Reste einer abgebrochenen Berührung verwerfen
      undoDrag();
      gesture.current = null;
      pointers.current.clear();
      touchesPlan.current = false;
    }
    const svg = svgNode();
    const outside = !svg || !svg.contains(e.target); // neben dem Plan zählt ein Finger nur beim Vergrößern
    if (pointers.current.size > 1 || (outside && e.pointerType !== 'touch')) return;
    if (!outside) {
      e.preventDefault();
      svg.setPointerCapture(e.pointerId);
      touchesPlan.current = true;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size > 1) {
      undoDrag();
      if (touchesPlan.current) startGesture(svg, false);
      return;
    }
    if (outside) return;
    const p = toMeters(svg, { x: e.clientX, y: e.clientY });
    if (tool && tool.type !== 'place') {
      const x = snap(p.x, 0.5), y = snap(p.y, 0.5);
      setDraft({ wall: tool.type === 'wall', x0: x, y0: y, x1: x, y1: y });
      return;
    }
    const group = !tool && e.target.closest('[data-id]');
    const touched = group && plan.items.find((i) => i.id === group.dataset.id);
    // Verschieben lässt sich nur, was vorher angetippt wurde, sonst verrutscht beim Vergrößern und Schieben des Bildes etwas.
    // Ein Beet lässt sich dabei auch an seinen Pflanzen anfassen.
    const handle = e.target.closest('.gpl-handle');
    if (!current || !(handle || touched === current || contains(current, p.x, p.y))) {
      startGesture(svg, true);
      gesture.current.item = touched;
      return;
    }
    const item = current;
    const start = { tap: { at: p, item: touched, x: e.clientX, y: e.clientY } };
    if (handle) {
      drag.current = { ...start, item, resizing: true, x: p.x, y: p.y, w: item.w, h: item.h, before: [[item, { ...item }]] };
      return;
    }
    // Was in einem Beet oder Raum steht, wandert mit
    const inside = !isArea(item) ? [] : plan.items.filter((i) =>
      (i.t === 'pl' || i.t === 'furn') && contains(item, i.x + i.w / 2, i.y + i.h * (i.t === 'pl' ? 1 : 0.5)));
    drag.current = {
      ...start, item, x: p.x - item.x, y: p.y - item.y,
      inside: inside.map((i) => [i, i.x - item.x, i.y - item.y]),
      before: [item, ...inside].map((i) => [i, { ...i }])
    };
  }

  function onPointerMove(e) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesture.current) { moveGesture(svgNode()); return; }
    const p = toMeters(svgNode(), { x: e.clientX, y: e.clientY });
    if (draft) {
      let x1 = snap(p.x, 0.5), y1 = snap(p.y, 0.5);
      if (draft.wall) { // Wände laufen gerade
        if (Math.abs(x1 - draft.x0) > Math.abs(y1 - draft.y0)) y1 = draft.y0;
        else x1 = draft.x0;
      }
      setDraft({ ...draft, x1, y1 });
      return;
    }
    if (!drag.current) return;
    const { item, resizing, x, y, inside, moved, tap } = drag.current;
    if (!moved && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < TAP) return; // vielleicht kommt noch ein zweiter Finger
    if (resizing) resize(item, drag.current, p, plan);
    else {
      item.x = clamp(snap(p.x - x), -item.w / 2, plan.W - item.w / 2);
      item.y = clamp(snap(p.y - y), -item.h / 2, plan.H - item.h / 2);
      for (const [child, dx, dy] of inside) Object.assign(child, { x: item.x + dx, y: item.y + dy });
    }
    drag.current.moved = true;
    redraw();
  }

  function onPointerUp(e) {
    if (!pointers.current.delete(e.pointerId)) return;
    if (gesture.current) {
      const done = gesture.current;
      gesture.current = null;
      if (pointers.current.size) startGesture(svgNode(), false); // der zweite Finger liegt noch auf
      else if (done.tap && e.type === 'pointerup') tapped(done);
      return;
    }
    if (draft) { finishDrawing(draft); return; }
    if (!drag.current) return;
    const { item, resizing, moved, tap } = drag.current;
    drag.current = null;
    if (!moved) { // nur angetippt, z. B. eine Pflanze im gewählten Beet
      if (e.type === 'pointerup') tapped(tap);
      return;
    }
    if (item.t === 'pl' && !resizing) assignToArea(scene, item);
    changed();
  }

  // Bewegen und Loslassen gelten im ganzen Fenster, damit kein Finger verloren geht, der neben den Plan rutscht
  const handlers = useRef();
  handlers.current = { pointermove: onPointerMove, pointerup: onPointerUp, pointercancel: onPointerUp };
  useLayoutEffect(() => {
    const types = Object.keys(handlers.current);
    const handle = (e) => handlers.current[e.type](e);
    for (const type of types) window.addEventListener(type, handle);
    return () => { for (const type of types) window.removeEventListener(type, handle); };
  }, []);

  // Am Computer: Strg und Mausrad oder zwei Finger auf dem Touchpad
  function onWheel(e) {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    const at = toMeters(e.currentTarget, { x: e.clientX, y: e.clientY });
    setView(viewAround(plan, at, part.w * Math.exp(clamp(e.deltaY, -50, 50) / 100), (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height));
  }

  return (
    <div class={'gpl-wrap' + (tool ? ' drawing' : '')} onPointerDown={onPointerDown}>
      <div class="gpl-box" ref={box}>
        {width > 0 && <Scene scene={scene} plan={plan} view={part} selected={current} draft={draft} grownId={grownId} screenWidth={width} onWheel={onWheel} />}
        {tool && <div class="gpl-hint" {...tr(HINTS[tool.type](scene))} />}
      </div>
      {view
        ? <button type="button" class="alt gpl-all" onClick={() => setView(null)} {...tr(scene === 'in' ? 'Ganze Wohnung' : 'Ganzes Grundstück')} />
        : !current && !tool && <p class="note gpl-tip" {...tr('Zum Vergrößern zwei Finger auseinanderziehen.')} />}
      <Toolbar scene={scene} selected={current} tool={tool} setTool={setTool} select={select} onChange={changed} onDetails={onDetails} />
      <Tray scene={scene} onPick={(plant) => setTool({ type: 'place', plant })} />
    </div>
  );
}
