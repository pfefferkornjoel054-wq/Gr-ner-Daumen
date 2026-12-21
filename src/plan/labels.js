export const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const PRIORITIES = [[1, 'Niedrig', '🟢'], [2, 'Mittel', '🟡'], [3, 'Hoch', '🔴']];
export const EFFORTS = [[1, 'Gering'], [2, 'Mittel'], [3, 'Hoch']];

export const priorityText = (pri) => `${PRIORITIES[pri - 1][2]} Prio: ${PRIORITIES[pri - 1][1]}`;
export const effortText = (eff) => `💪 Aufwand: ${EFFORTS[eff - 1][1]}`;
export const nextLevel = (n) => (n % 3) + 1; // 1, 2, 3, wieder 1

export const shortDate = (date) => date.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
