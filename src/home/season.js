export const SEASON_TIPS = {
  spring: 'Jetzt aussäen und Beete vorbereiten. Gießen Sie lieber morgens.',
  summer: 'Gießen Sie früh am Morgen und mulchen Sie die Beete gegen Austrocknung.',
  autumn: 'Jetzt Tulpenzwiebeln stecken und Laub von den Beeten rechen.',
  winter: 'Vogelfutter auffüllen und empfindliche Töpfe nah an die Hauswand stellen.'
};

export function season(date) {
  const m = date.getMonth() + 1;
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}
