// Zweig in Linienzeichnung, passend zur Jahreszeit. Zeichnet sich beim Öffnen einmal selbst (siehe gh-design.css).
const STEM = [[176, -6], [150, 52], [118, 96], [62, 188]];
const LEAF = 'M0 0 C7 -9 20 -9 30 0 C20 9 7 9 0 0Z M2 0 H27';

function pointAt(t) {
  const u = 1 - t;
  return [0, 1].map((k) => u ** 3 * STEM[0][k] + 3 * u * u * t * STEM[1][k] + 3 * u * t * t * STEM[2][k] + t ** 3 * STEM[3][k]);
}

const delay = (s) => ({ '--d': s.toFixed(2) + 's' });

function Twig({ i, season }) {
  const t = 0.1 + i * 0.095;
  const [x, y] = pointAt(t);
  const [x2, y2] = pointAt(t + 0.01);
  const side = i % 2 ? 1 : -1;
  const angle = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI + side * 58;
  return (
    <>
      <path class="lf" pathLength="1" style={delay(0.35 + i * 0.09)} d={LEAF}
        transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${(1.15 - i * 0.05).toFixed(2)})`} />
      {season === 'winter' && i % 3 === 1 && <>
        <circle class="dot" style={delay(1.2 + i * 0.05)} cx={x - side * 8} cy={y + 6} r="3.4" />
        <circle class="dot" style={delay(1.25 + i * 0.05)} cx={x - side * 3} cy={y + 11} r="2.8" />
      </>}
      {season === 'spring' && i % 3 === 0 && (
        <g class="fl" style={delay(1.2 + i * 0.05)} transform={`translate(${(x + side * 12).toFixed(1)} ${(y - 4).toFixed(1)})`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="2.6" ry="5" cy="-5" transform={`rotate(${a})`} />)}
          <circle r="1.8" />
        </g>
      )}
    </>
  );
}

export function Branch({ season }) {
  return (
    <div class="gh-art">
      <svg class="gh-branch" viewBox="0 0 190 200" aria-hidden="true">
        <g class="sw">
          <path class="ln" pathLength="1" d={`M${STEM[0]} C${STEM[1]} ${STEM[2]} ${STEM[3]}`} />
          {Array.from({ length: 9 }, (_, i) => <Twig key={i} i={i} season={season} />)}
        </g>
      </svg>
    </div>
  );
}
