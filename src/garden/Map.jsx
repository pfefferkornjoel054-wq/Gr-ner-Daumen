// Garten- oder Wohnungsplan mit Bedienung: antippen, verschieben, Größe ziehen, zeichnen
import { useLayoutEffect, useReducer, useRef, useState } from 'preact/hooks';
import { tr } from '../i18n.js';
import { toast, useGardenData } from '../legacy.js';
import { addArea, assignToArea, placePlant, syncMap } from './areas.js';
import { isBedKind, sizeOfKind } from './catalog.js';
import { clamp, contains, distanceToWall, snap } from './geometry.js';
import { isArea, map, newId, saveMap } from './map.js';
import { askName } from './mapSheets.jsx';
import { BED_NAMES, ROOM_NAMES } from './names.js';
import { createPlant } from './plants.js';
import { Scene } from './Scene.jsx';
import { Toolbar } from './Toolbar.jsx';
import { Tray } from './Tray.jsx';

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

function toMeters(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());
  return { x: p.x, y: p.y };
}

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
  const drag = useRef(null);
  if (width) syncMap(width);
  const plan = map[scene];

  function changed() {
    saveMap();
    redraw();
  }

  function place(p) {
    setTool(null);
    if (tool.plant || tool.name) {
      const item = placePlant(scene, tool.plant || createPlant(tool.name), p, width);
      setSelected(item);
      setGrownId(item.id);
      return;
    }
    const [w, h] = sizeOfKind(tool.kind);
    const spot = { x: clamp(snap(p.x - w / 2), 0, plan.W - w), y: clamp(snap(p.y - h / 2), 0, plan.H - h), w, h };
    if (isBedKind(tool.kind)) {
      askName('Wie heißt das Beet?', (name) => setSelected(addArea(scene, name, { spot, raised: tool.kind === 'hochbeet' })), { chips: BED_NAMES });
      return;
    }
    const item = { id: newId(), t: scene === 'in' ? 'furn' : 'obj', k: tool.kind, ...spot, r: 0 };
    plan.items.push(item);
    setSelected(item);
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
    askName(scene === 'in' ? 'Wie heißt der Raum?' : 'Wie heißt das Beet?', (name) => setSelected(addArea(scene, name, { spot })),
      { chips: scene === 'in' ? ROOM_NAMES : BED_NAMES });
  }

  function onPointerDown(e) {
    if (e.button > 0) return;
    const p = toMeters(e);
    if (tool) e.preventDefault();
    if (tool && tool.type === 'place') { place(p); return; }
    if (tool) {
      const x = snap(p.x, 0.5), y = snap(p.y, 0.5);
      setDraft({ wall: tool.type === 'wall', x0: x, y0: y, x1: x, y1: y });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    const group = e.target.closest('[data-id]');
    const item = group && plan.items.find((i) => i.id === group.dataset.id);
    if (!item) {
      setSelected((scene === 'in' && plan.walls.find((wall) => distanceToWall(p, wall) < 0.3)) || null);
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.target.closest('.gpl-handle')) {
      drag.current = { item, resizing: true, x: p.x, y: p.y, w: item.w, h: item.h };
      return;
    }
    setSelected(item);
    // Was in einem Beet oder Raum steht, wandert mit
    const inside = !isArea(item) ? [] : plan.items.filter((i) =>
      (i.t === 'pl' || i.t === 'furn') && contains(item, i.x + i.w / 2, i.y + i.h * (i.t === 'pl' ? 1 : 0.5)));
    drag.current = { item, x: p.x - item.x, y: p.y - item.y, inside: inside.map((i) => [i, i.x - item.x, i.y - item.y]) };
  }

  function onPointerMove(e) {
    if (draft) {
      const p = toMeters(e);
      let x1 = snap(p.x, 0.5), y1 = snap(p.y, 0.5);
      if (draft.wall) { // Wände laufen gerade
        if (Math.abs(x1 - draft.x0) > Math.abs(y1 - draft.y0)) y1 = draft.y0;
        else x1 = draft.x0;
      }
      setDraft({ ...draft, x1, y1 });
      return;
    }
    if (!drag.current) return;
    const p = toMeters(e);
    const { item, resizing, x, y, inside } = drag.current;
    if (resizing) resize(item, drag.current, p, plan);
    else {
      item.x = clamp(snap(p.x - x), -item.w / 2, plan.W - item.w / 2);
      item.y = clamp(snap(p.y - y), -item.h / 2, plan.H - item.h / 2);
      for (const [child, dx, dy] of inside) Object.assign(child, { x: item.x + dx, y: item.y + dy });
    }
    drag.current.moved = true;
    redraw();
  }

  function onPointerUp() {
    if (draft) { finishDrawing(draft); return; }
    if (!drag.current) return;
    const { item, resizing, moved } = drag.current;
    drag.current = null;
    if (!moved) return;
    if (item.t === 'pl' && !resizing) assignToArea(scene, item);
    changed();
  }

  // Entferntes ist nicht mehr gewählt
  const current = plan.items.includes(selected) || (plan.walls || []).includes(selected) ? selected : null;
  return (
    <div class={'gpl-wrap' + (tool ? ' drawing' : '')}>
      <div class="gpl-box" ref={box}>
        {width > 0 && <Scene scene={scene} plan={plan} selected={current} draft={draft} grownId={grownId} screenWidth={width}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} />}
        {tool && <div class="gpl-hint" {...tr(HINTS[tool.type](scene))} />}
      </div>
      <Toolbar scene={scene} selected={current} tool={tool} setTool={setTool} select={setSelected} onChange={changed} onDetails={onDetails} />
      <Tray scene={scene} onPick={(plant) => setTool({ type: 'place', plant })} />
    </div>
  );
}
