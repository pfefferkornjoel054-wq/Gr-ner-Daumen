// Pflanze mit ihren Aufgaben an die Familie schicken
import { toast } from '../legacy.js';

export async function sharePlant(plant) {
  const tasks = (plant.todos || []).map((task) => `${task.done ? '✅' : '⬜'} ${task.t}`);
  const text = [`🌿 Gartenhelfer: ${plant.name}${plant.diag ? ` (${plant.diag})` : ''}`, ...tasks].join('\n');
  if (navigator.share) {
    try { await navigator.share({ text }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Der Text ist kopiert. Fügen Sie ihn in WhatsApp ein.');
  } catch (e) {
    window.prompt(window.GH_T('Text zum Kopieren:'), text);
  }
}
