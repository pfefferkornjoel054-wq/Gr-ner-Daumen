import { DAY, atNoon, isoDay } from '../tasks.js';

// Tipps je Jahreszeit; jeden Tag kommt der nächste an die Reihe. Übersetzungen stehen in i18n/
export const SEASON_TIPS = {
  spring: [
    'Jetzt aussäen und Beete vorbereiten. Gießen Sie lieber morgens.',
    'Schneiden Sie Rosen, wenn die Forsythien blühen.',
    'Härten Sie junge Pflanzen ab: tagsüber hinaus, nachts ins Haus.',
    'Setzen Sie Tomaten erst nach den Eisheiligen Mitte Mai ins Freie.',
    'Lockern Sie die Erde im Beet und arbeiten Sie reifen Kompost ein.',
    'Topfen Sie Zimmerpflanzen um, wenn die Wurzeln keinen Platz mehr haben.',
    'Zupfen Sie Unkraut, solange es noch klein ist.',
    'Schneiden Sie Hecken jetzt nicht stark zurück. Vögel brüten darin.',
    'Lassen Sie die Blätter verblühter Tulpen stehen, bis sie gelb sind.',
    'Suchen Sie abends nach Schnecken und sammeln Sie sie ab.'
  ],
  summer: [
    'Gießen Sie früh am Morgen und mulchen Sie die Beete gegen Austrocknung.',
    'Gießen Sie Beete lieber selten und gründlich, direkt an der Wurzel.',
    'Brechen Sie bei Stabtomaten die kleinen Triebe in den Blattachseln aus.',
    'Schneiden Sie Verblühtes ab. Viele Blumen blühen dann noch einmal.',
    'Ernten Sie Zucchini jung. Dann wachsen neue nach.',
    'Mähen Sie den Rasen bei Hitze nicht zu kurz.',
    'Ernten Sie Kräuter am Vormittag, wenn der Tau getrocknet ist.',
    'Stellen Sie eine flache Schale mit Wasser für Vögel und Bienen auf.',
    'Schauen Sie auch unter die Blätter. Dort sitzen oft Blattläuse.',
    'Stellen Sie Topfpflanzen an sehr heißen Tagen in den Halbschatten.'
  ],
  autumn: [
    'Jetzt Tulpenzwiebeln stecken und Laub von den Beeten rechen.',
    'Holen Sie empfindliche Topfpflanzen vor dem ersten Frost ins Haus.',
    'Pflanzen Sie jetzt Sträucher und Bäume. Der Boden ist noch warm.',
    'Ernten Sie Äpfel, wenn sie sich mit einer leichten Drehung lösen.',
    'Entleeren Sie Gartenschlauch und Regentonne, bevor es friert.',
    'Lassen Sie in einer Ecke einen Laubhaufen für Igel liegen.',
    'Graben Sie Dahlien aus, sobald der Frost das Laub schwarz gefärbt hat.',
    'Stecken Sie jetzt Knoblauch für die Ernte im nächsten Sommer.',
    'Düngen Sie Zimmerpflanzen jetzt weniger. Sie wachsen kaum noch.',
    'Decken Sie leere Beete mit Laub oder Mulch ab.'
  ],
  winter: [
    'Vogelfutter auffüllen und empfindliche Töpfe nah an die Hauswand stellen.',
    'Gießen Sie immergrüne Pflanzen an frostfreien Tagen auch im Winter.',
    'Schütteln Sie schweren, nassen Schnee vorsichtig von den Ästen.',
    'Betreten Sie den Rasen nicht, wenn er gefroren ist.',
    'Die meisten Zimmerpflanzen brauchen jetzt wenig Wasser. Fühlen Sie vorher die Erde.',
    'Wischen Sie den Staub von den Blättern Ihrer Zimmerpflanzen.',
    'Reinigen und schärfen Sie jetzt Ihre Gartenschere.',
    'Prüfen Sie Ihr altes Saatgut und bestellen Sie, was fehlt.',
    'Lassen Sie Laubhaufen liegen. Darin schlafen vielleicht Igel.',
    'Schauen Sie nach eingelagerten Knollen und entfernen Sie faule.'
  ]
};

export function season(date) {
  const m = date.getMonth() + 1;
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}

export function tipOfTheDay(date) {
  const tips = SEASON_TIPS[season(date)];
  return tips[Math.floor(atNoon(isoDay(date)).getTime() / DAY) % tips.length];
}
