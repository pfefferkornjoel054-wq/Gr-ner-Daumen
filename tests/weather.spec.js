// Wetter und „So geht’s“, ohne echte Abfragen beim Wetterdienst oder der KI
const { test, expect } = require('playwright/test');
const { openApp } = require('./helpers');
const handler = require('../api/weather.js');

const HOUR = 36e5;
const NOW = new Date('2026-05-06T10:00:00'); // Mittwoch
const PLACE = JSON.stringify({ reg: 'Dornbirn, Vorarlberg, Österreich' });
const json = (route, body, status = 200) => route.fulfill({ status, body: JSON.stringify(body), contentType: 'application/json' });
const stored = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);

// days: je Tag ab heute { min, max, rain }; tags um 14 Uhr am wärmsten, nachts um 4 Uhr am kältesten
function forecast(days, more = {}) {
  const hours = [];
  days.forEach(({ min = 8, max = 18, rain = 0 }, i) => {
    for (let h = i ? 0 : 10; h < 24; h++) {
      const temp = h === 4 ? min : h === 14 ? max : (min + max) / 2;
      hours.push({ t: new Date(2026, 4, 6 + i, h).toISOString(), h: 1, min: temp, max: temp, rain: h === 15 ? rain : 0 });
    }
  });
  return (route) => json(route, { place: 'Dornbirn', region: false, hours, ...more });
}
const open = async (page, opts) => { await page.clock.setFixedTime(NOW); return openApp(page, opts); };
const garden = (bed, t = 'Tomaten gießen') => JSON.stringify([{ name: 'Tomate', diag: '', bed, todos: [], cs: '2026-05-04', cal2: [{ t, wk: 0, done: false }] }]);
const DRY = {}, WET = { rain: 9 };

test('Wetterkarte zeigt drei Tage und warnt vor Regen und Frost', async ({ page }) => {
  let asked = '';
  const answer = forecast([DRY, { min: -1, max: 9, rain: 9 }, DRY, DRY]);
  const errors = await open(page, { local: { gset: PLACE, gh2: '[]' }, weather: (r) => { asked = r.request().url(); return answer(r); } });
  const card = page.locator('.gh-weather');
  await expect(card.locator('.days')).toBeHidden(); // auf der Startseite nur eine kleine Zeile
  await expect(card.locator('summary')).toContainText('Frost möglich');
  await card.locator('summary').click();
  await expect(card.locator('.days')).toBeVisible();
  await expect(card).toContainText('Dornbirn');
  await expect(card.locator('.days > div')).toHaveCount(3);
  await expect(card.locator('.days > div').nth(1)).toContainText('−1° / 9°');
  await expect(card).toContainText('Bis morgen früh kann es Frost geben.');
  await expect(card).toContainText('Morgen regnet es.');
  await expect(card).toContainText('MET Norway');
  expect(decodeURIComponent(asked)).toContain('ort=Dornbirn, Vorarlberg, Österreich');
  expect(errors).toEqual([]);
});

test('Hitze: morgens gießen, Regen am nächsten Tag ändert daran nichts', async ({ page }) => {
  await open(page, { local: { gset: PLACE, gh2: garden('Hochbeet') }, weather: forecast([{ min: 20, max: 33 }, WET, DRY]) });
  await expect(page.locator('.gh-weather')).toContainText('Es wird heiß.');
  await expect(page.locator('.gh-weather')).not.toContainText('Morgen regnet es.');
});

test('Gießen draußen rückt auf einen trockenen Tag, im Zimmer und auf dem Balkon nicht', async ({ page }) => {
  const plants = ['Hochbeet', '🏠 Küche', 'Balkon'].flatMap((bed) => JSON.parse(garden(bed)));
  const run = async (list) => {
    await page.evaluate((v) => { window.gp.splice(0, window.gp.length, ...v); window.save2(); }, list);
    await page.locator('#nav button', { hasText: 'Start' }).click();
    await page.locator('#nav button', { hasText: 'Plan' }).click();
    return (await stored(page, 'gh2')).map((p) => p.cal2[0].dd);
  };
  await open(page, { local: { gset: PLACE, gh2: '[]' }, weather: forecast([WET, DRY, DRY, DRY, DRY]) });
  await expect(page.locator('.gh-weather')).toContainText('Heute regnet es.');
  expect(await run([plants[0]])).toEqual(['2026-05-08']); // Mittwoch Regen, Donnerstag ist die Erde noch nass
  expect(await run([plants[1]])).toEqual(['2026-05-06']);
  expect(await run([plants[2]])).toEqual(['2026-05-06']);
});

test('Regnet es die ganze Woche, bleibt die Aufgabe mit Hinweis stehen', async ({ page }) => {
  await open(page, { local: { gset: PLACE, gh2: garden('Hochbeet') }, weather: forecast([WET, WET, WET, WET, WET]) });
  await expect(page.locator('.gh-weather')).toBeVisible();
  await page.locator('#nav button', { hasText: 'Plan' }).click();
  await expect(page.locator('#pn .task')).toContainText('🌧️ Regen: Draußen müssen Sie wohl nicht gießen.');
});

test('Ohne Ort fragt die App nach dem Ort und holt kein Wetter', async ({ page }) => {
  let calls = 0;
  await open(page, { local: { gh2: garden('Hochbeet') }, weather: (r) => { calls++; return json(r, { hours: [] }); } });
  await page.getByRole('button', { name: 'Ort eintragen' }).click();
  await expect(page.locator('#set-s')).not.toHaveClass(/hide/);
  expect(calls).toBe(0);
});

test('Fällt der Wetterdienst aus, läuft die App ohne Wetterkarte weiter', async ({ page }) => {
  let calls = 0;
  const errors = await open(page, { local: { gset: PLACE, gh2: garden('Hochbeet') }, weather: (r) => { calls++; return json(r, { hours: [] }, 502); } });
  await expect(page.locator('.gh-week .gpl-task')).toBeVisible();
  await page.locator('.gh-week .gpl-task input').click();
  await expect(page.locator('.gh-weather')).toHaveCount(0);
  expect(calls).toBe(1); // nicht bei jeder Änderung neu fragen
  expect(errors).toEqual([]);
});

const GUIDE = { dauer: '10 Minuten', werkzeug: ['Gießkanne'], schritte: ['Erde fühlen.', 'Langsam am Boden gießen.'], fehler: ['Nicht über die Blätter gießen.'], fertig: 'Die Erde ist feucht.' };

test('So geht’s: Anleitung passend zur Erfahrung, beim zweiten Mal ohne KI', async ({ page }) => {
  const prompts = [];
  const errors = await open(page, { local: { gset: JSON.stringify({ erf: 'Anfänger' }), gh2: garden('Hochbeet') }, ai: (r) => { prompts.push(r.request().postDataJSON().prompt); return json(r, { data: GUIDE }); } });
  const button = page.locator('.gh-week').getByRole('button', { name: 'So geht’s' });
  await button.click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.locator('ol li')).toHaveText(GUIDE.schritte);
  await expect(sheet).toContainText('Gießkanne');
  await expect(sheet.getByRole('button', { name: 'Genauer erklären' })).toHaveCount(0);
  expect(prompts[0]).toContain('zum ersten Mal');
  expect(prompts[0]).toContain('Tomaten gießen');
  await sheet.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.locator('#home')).not.toHaveClass(/hide/);
  await button.click();
  await expect(sheet.locator('ol li')).toHaveCount(2);
  expect(prompts).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('So geht’s: Erfahrene bekommen es knapp und können „Genauer erklären“ wählen', async ({ page }) => {
  const prompts = [];
  await open(page, { local: { gset: JSON.stringify({ erf: 'sehr erfahren' }), gh2: garden('Hochbeet') }, ai: (r) => { prompts.push(r.request().postDataJSON().prompt); return json(r, { data: GUIDE }); } });
  await page.locator('#nav button', { hasText: 'Plan' }).click();
  await page.locator('#pn').getByRole('button', { name: 'So geht’s' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'Genauer erklären' }).click();
  await expect(sheet.locator('ol li')).toHaveCount(2);
  expect(prompts[0]).toContain('höchstens 3 knappen Schritten');
  expect(prompts[1]).toContain('zum ersten Mal');
});

test('So geht’s: bei einem Fehler kann man es noch einmal versuchen', async ({ page }) => {
  let broken = true;
  await open(page, { local: { gh2: garden('Hochbeet') }, ai: (r) => (broken ? json(r, {}, 502) : json(r, { data: GUIDE })) });
  await page.locator('.gh-week').getByRole('button', { name: 'So geht’s' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toContainText('Die Anleitung ist gerade nicht möglich.');
  broken = false;
  await sheet.getByRole('button', { name: 'Noch einmal versuchen' }).click();
  await expect(sheet.locator('ol li')).toHaveCount(2);
});

test('Wetter und Anleitung auf Englisch: feste Texte ohne KI', async ({ page }) => {
  const prompts = [];
  await open(page, { local: { gl: 'en', gset: PLACE, gh2: garden('Hochbeet', 'Water the tomatoes') }, weather: forecast([{ ...WET }, DRY, DRY]), ai: (r) => { prompts.push(r.request().postDataJSON().prompt); return json(r, { data: GUIDE }); } });
  await expect(page.locator('.gh-weather')).toContainText('It’s raining today.');
  await expect(page.locator('.gh-weather')).toContainText('Tomorrow');
  await page.locator('.gh-week').getByRole('button', { name: 'How to do it' }).click();
  await expect(page.getByRole('dialog')).toContainText('What you need');
  await page.waitForTimeout(700); // so lange wartet gh-i18n.js, bevor es fehlende Texte übersetzen lässt
  expect(prompts.filter((p) => p.startsWith('Übersetze') && !p.endsWith('["Water the tomatoes"]'))).toEqual([]);
});

// ---------- Server-Funktion /api/weather ----------
async function call(ort, { places, met }) {
  const seen = [];
  const orig = global.fetch, log = console.error;
  console.error = () => {};
  global.fetch = async (url, o) => {
    seen.push({ url: String(url), agent: o.headers['User-Agent'] });
    if (String(url).includes('photon')) return { ok: true, json: async () => ({ features: places }) };
    return met ? { ok: true, json: async () => met } : { ok: false, status: 503 };
  };
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(j) { this.body = j; return this; } };
  try { await handler({ headers: {}, query: { ort } }, res); } finally { global.fetch = orig; console.error = log; }
  return { res, seen };
}
const spot = (name, lon, lat, type = 'city') => ({ properties: { name, state: 'Vorarlberg', country: 'Österreich', type }, geometry: { coordinates: [lon, lat] } });
const MET = { properties: { timeseries: [
  { time: '2026-05-06T10:00:00Z', data: { instant: { details: { air_temperature: 12 } }, next_1_hours: { details: { precipitation_amount: 0.4 } }, next_6_hours: { details: { precipitation_amount: 3 } } } },
  { time: '2026-05-06T12:00:00Z', data: { instant: { details: { air_temperature: 14 } }, next_6_hours: { details: { precipitation_amount: 2, air_temperature_min: 9, air_temperature_max: 15 } } } },
  { time: '2026-05-06T18:00:00Z', data: { instant: { details: { air_temperature: 10 } } } }
] } };

test('Wetter-Server: nimmt genau den gewählten Ort, rundet die Lage und fasst zusammen', async () => {
  const { res, seen } = await call('Dornbirn, Vorarlberg, Österreich', { places: [spot('Bezirk Dornbirn', 9.9, 47.3, 'county'), spot('Dornbirn', 9.74386, 47.41257)], met: MET });
  expect(seen[1].url).toContain('lat=47.41&lon=9.74');
  expect(seen[1].agent).toContain('Gartenhelfer');
  expect(res.body).toEqual({ place: 'Dornbirn', region: false, hours: [
    { t: '2026-05-06T10:00:00Z', h: 1, min: 12, max: 12, rain: 0.4 }, { t: '2026-05-06T12:00:00Z', h: 6, min: 9, max: 15, rain: 2 }
  ] });
  expect(res.headers['Cache-Control']).toContain('s-maxage=3600');
});
test('Wetter-Server: unbekannter Ort und Ausfall des Wetterdienstes', async () => {
  expect((await call('Xyzzy', { places: [] })).res.body).toEqual({ hours: [], unknown: true });
  const { res } = await call('Dornbirn', { places: [spot('Dornbirn', 9.7, 47.4)] });
  expect(res.code).toBe(502);
  expect(res.headers['Cache-Control']).toBe('no-store');
});
