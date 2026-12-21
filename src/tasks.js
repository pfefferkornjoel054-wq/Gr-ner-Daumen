// Offene Aufgaben dieser Woche: aus Foto-Prüfungen, Pflegeplänen und eigenen Aufgaben, Wichtiges zuerst.
export const DAY = 864e5;
export const WEEK = 7 * DAY;

export function isoDay(value) {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Mittag statt Mitternacht, damit die Zeitumstellung keinen Tag verschiebt
export const atNoon = (day) => new Date(day + 'T12:00:00');

export function monday(date = new Date()) {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

// keep: gerade abgehakte Aufgaben, die noch durchgestrichen stehen bleiben
export function weekTasks(plants, own, keep) {
  const start = isoDay(monday());
  const end = isoDay(monday().getTime() + 6 * DAY);
  const visible = (task) => !task.done || keep.has(task);
  const list = [];
  for (const plant of plants) {
    for (const task of plant.todos || []) {
      if (visible(task)) list.push({ task, plant, pri: plant.pri || 2 });
    }
    for (const task of plant.cal2 || []) {
      const due = task.dd || (plant.cs ? isoDay(atNoon(plant.cs).getTime() + task.wk * WEEK) : start);
      if (visible(task) && due <= end) list.push({ task, plant, pri: task.pri || 2 });
    }
  }
  for (const task of own) {
    if (visible(task) && (task.dd || task.due || task.from || start) <= end) list.push({ task, pri: task.pri || 2 });
  }
  return list.sort((a, b) => b.pri - a.pri);
}
