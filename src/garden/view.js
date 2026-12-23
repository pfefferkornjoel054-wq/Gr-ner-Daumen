// Ausschnitt des Plans: { x, y, w } in Metern, w ist die sichtbare Breite. null = das ganze Grundstück.
import { clamp } from './geometry.js';

const CLOSEST = 2; // so viele Meter Breite sieht man bei der stärksten Vergrößerung

// Höhe des Bildes im Verhältnis zur Breite: sehr schmale oder lange Grundstücke bekommen einen Rand
const shape = ({ W, H }) => clamp(H / W, 0.6, 1.1);
const fullWidth = (plan) => Math.max(plan.W, plan.H / shape(plan));
// Ist mehr zu sehen, als das Grundstück groß ist, steht es in der Mitte.
// margin: so weit darf man über den Rand hinaus schieben, damit auch ein Beet in der Ecke in die Mitte kommt.
const place = (start, visible, total, margin) => (visible >= total + 2 * margin ? (total - visible) / 2 : clamp(start, -margin, total - visible + margin));

export function visiblePart(plan, view) {
  const full = fullWidth(plan);
  const w = Math.min(view ? view.w : Infinity, full);
  const h = w * shape(plan);
  const beyond = 0.5 * (1 - w / full); // wächst mit der Vergrößerung, damit beim Verkleinern nichts springt
  return { x: place(view ? view.x : 0, w, plan.W, w * beyond), y: place(view ? view.y : 0, h, plan.H, h * beyond), w, h };
}

// Zeigt w Meter Breite, der Punkt p liegt dabei an der Stelle fx, fy des Bildes (0 bis 1)
export function viewAround(plan, p, w, fx = 0.5, fy = 0.5) {
  const full = fullWidth(plan);
  const width = Math.max(w, Math.min(CLOSEST, full));
  if (width >= full * 0.999) return null;
  const { x, y } = visiblePart(plan, { x: p.x - fx * width, y: p.y - fy * width * shape(plan), w: width });
  return { x, y, w: width };
}
export const isClosest = (view) => !!view && view.w <= CLOSEST;
