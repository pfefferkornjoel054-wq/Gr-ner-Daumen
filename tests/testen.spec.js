// Fragebogen für Tester (testen.html)
const { test, expect } = require('playwright/test');
const { openApp, BASE } = require('./helpers');

async function openForm(page) {
  await page.addInitScript(() => { navigator.share = async (data) => { window.shared = data.text; }; });
  const errors = await openApp(page);
  await page.goto(BASE + 'testen.html');
  return errors;
}
const task = (page, n) => page.locator('#tasks fieldset').nth(n);

test('Fragebogen: Antworten bleiben gespeichert und gehen als Text hinaus', async ({ page }) => {
  const errors = await openForm(page);
  await task(page, 0).getByText('Ging leicht').click();
  await expect(task(page, 0).locator('textarea')).toBeHidden();
  await task(page, 1).getByText('Mit Mühe').click();
  await task(page, 1).locator('textarea').fill('Knopf nicht gefunden');
  await task(page, 2).getByText('Teilweise').click();
  await page.getByLabel('Ihr Name (freiwillig)').fill('Anna');
  await page.reload();
  await expect(task(page, 1).locator('textarea')).toHaveValue('Knopf nicht gefunden');
  await page.getByText('Antworten verschicken').click();
  await expect(page.locator('#status')).toContainText('Vielen Dank');
  const text = await page.evaluate(() => window.shared);
  expect(text).toContain('Gartenhelfer-Test* von Anna');
  expect(text).toContain('1. App öffnen: Ging leicht\n2. Pflanze eintragen: Mit Mühe. Knopf nicht gefunden\n');
  expect(text).toContain('Ergebnis richtig? Teilweise');
  expect(text).toContain('6. Gartenplan: keine Antwort');
  await page.getByText('Für die nächste Person leeren').click();
  await expect(task(page, 1).locator('textarea')).toBeHidden();
  await expect(page.getByLabel('Ihr Name (freiwillig)')).toHaveValue('');
  expect(errors).toEqual([]);
});

test('Fragebogen: leer wird nichts verschickt, nichts ragt über den Rand', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openForm(page);
  await page.getByText('Antworten verschicken').click();
  await expect(page.locator('#status')).toHaveText('Sie haben noch nichts beantwortet.');
  expect(await page.evaluate(() => window.shared)).toBeUndefined();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
