// Maße im Plan sind Meter, der Ursprung ist oben links
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const snap = (v, step = 0.25) => Math.round(v / step) * step;
export const contains = (area, x, y) => x >= area.x && x <= area.x + area.w && y >= area.y && y <= area.y + area.h;
export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Abstand eines Punkts von einer Wand [x1, y1, x2, y2]
export function distanceToWall(p, [x1, y1, x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = clamp(((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - x1 - t * dx, p.y - y1 - t * dy);
}
