// Pflegeplan nach vier Wochen erneuern, ohne echte KI
const { test, expect } = require('playwright/test');
const { openApp } = require('./helpers');

const NOW = '2026-06-01T08:00:00'; // Montag, genau vier Wochen nach dem 4. Mai
const task = (t, more = {}) => ({ t, wk: 0, pri: 2, eff: 1, done: false, ...more });
const plant = (name, cs, cal2 = [task('Gießen', { done: true }), task('Schneiden')]) => ({ name, diag: '', bed: 'Hochbeet', todos: [], at: 1, cs, cal2 });
const stored = async (page) => JSON.parse(await page.evaluate(() => localStorage.getItem('gh2')));
const texts = async (page) => (await stored(page)).map((p) => p.cal2.map((t) => t.t).join());

function fakeAI(prompts, answer) {
  return (route) => {
    const { prompt } = route.request().postDataJSON();
    prompts.push(prompt);
    const count = (prompt.match(/^\d+\. "/gm) || []).length;
    const plaene = Array.from({ length: count }, (_, i) => ({ nr: i + 1, prioritaet: 2, aufgaben: [{ woche: 1, text: 'Neu', prioritaet: 2, aufwand: 1 }] }));
    return route.fulfill(answer || { body: JSON.stringify({ data: { plaene } }), contentType: 'application/json' });
  };
}
async function open(page, plants, opts = {}, now = NOW) {
  const prompts = [];
  await page.clock.setFixedTime(new Date(now));
  const errors = await openApp(page, { ai: fakeAI(prompts, opts.answer), ...opts, local: { gh2: JSON.stringify(plants), ...opts.local } });
  return { prompts, errors };
}

test('Abgelaufene Pläne werden gemeinsam erneuert, laufende bleiben', async ({ page }) => {
  const { prompts, errors } = await open(page, [plant('Tomate', '2026-05-04'), plant('Rose', '2026-05-11'), plant('Salat', '2026-04-06')]);
  await expect.poll(() => texts(page)).toEqual(['Neu', 'Gießen,Schneiden', 'Neu']);
  await expect(page.getByText('Neue Aufgaben für die nächsten 4 Wochen sind im Plan')).toBeVisible();
  expect((await stored(page)).map((p) => p.cs)).toEqual(['2026-06-01', '2026-05-11', '2026-06-01']);
  expect(prompts).toHaveLength(1);
  expect(prompts[0]).toContain('Zuletzt erledigt: Gießen. Nicht erledigt: Schneiden.');
  expect(errors).toEqual([]);
});

test('Am letzten Sonntag läuft der alte Plan noch', async ({ page }) => {
  const { prompts } = await open(page, [plant('Tomate', '2026-05-04')], {}, '2026-05-31T22:00:00');
  await page.waitForTimeout(400);
  expect(prompts).toHaveLength(0);
});

test('Selbst auf später gelegte Aufgaben bleiben im neuen Plan', async ({ page }) => {
  await open(page, [plant('Tomate', '2026-05-04', [task('Alt'), task('Zäune', { dd: '2026-06-10', fix: 1 })])]);
  await expect.poll(() => texts(page)).toEqual(['Zäune,Neu']);
  expect((await stored(page))[0].cal2[0]).toMatchObject({ dd: '2026-06-10', wk: 1 });
});

test('Viele Pflanzen: höchstens drei Anfragen am Tag', async ({ page }) => {
  const { prompts } = await open(page, Array.from({ length: 14 }, (_, i) => ({ ...plant('Pflanze ' + i, '2026-05-04'), at: i + 1 })));
  await expect.poll(async () => (await texts(page)).filter((t) => t === 'Neu').length).toBe(12);
  await page.reload();
  await page.waitForTimeout(500);
  expect(prompts).toHaveLength(3);
});

test('Fehler oder unbrauchbare Antwort: der alte Plan bleibt', async ({ page }) => {
  const { prompts, errors } = await open(page, [plant('Tomate', '2026-05-04')], { answer: { body: '{"data":{"plaene":[{"nr":1,"aufgaben":[]}]}}', contentType: 'application/json' } });
  await expect.poll(() => prompts.length).toBe(1);
  await page.evaluate(() => window.changed());
  await page.waitForTimeout(300);
  expect(prompts).toHaveLength(1);
  expect(await texts(page)).toEqual(['Gießen,Schneiden']);
  expect(errors).toEqual([]);
});

test('Mit Konto: zuerst abgleichen, damit ein altes Gerät neuere Daten nicht überschreibt', async ({ page }) => {
  const newer = JSON.stringify([plant('Tomate', '2026-06-01', [task('Vom anderen Gerät')])]);
  const { prompts } = await open(page, [plant('Tomate', '2026-05-04')], { user: { id: 'u1', email: 't@example.com' }, row: { gh2: newer, _ts: { gh2: 9e12 } } });
  await expect.poll(() => texts(page)).toEqual(['Vom anderen Gerät']);
  await page.waitForTimeout(500);
  expect(prompts).toHaveLength(0);
});

test('Mit Konto: nach dem Abgleich wird erneuert', async ({ page }) => {
  const own = JSON.stringify([plant('Tomate', '2026-05-04')]);
  await open(page, JSON.parse(own), { user: { id: 'u1', email: 't@example.com' }, row: { gh2: own, _ts: { gh2: 1 } } });
  await expect.poll(() => texts(page)).toEqual(['Neu']);
});
