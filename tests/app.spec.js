// Kernabläufe der App. Start: npx playwright test
const { test, expect } = require('playwright/test');
const { openApp, PLANTS, JPG, BASE } = require('./helpers');

test('Startseite lädt ohne Fehler, Leiste mit Start in der Mitte', async ({ page }) => {
  const errors = await openApp(page, { local: { gh2: PLANTS } });
  await expect(page.locator('#nav button')).toHaveText(['Garten', 'Plan', 'Start', 'Chat', 'Galerie']);
  await expect(page.locator('#nav button').nth(2)).toHaveClass(/on/);
  await expect(page.locator('.gh-ktip')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Aufgabe in der Kachel abhaken: Zahl sinkt, Startseite bleibt offen', async ({ page }) => {
  await openApp(page, { local: { gh2: PLANTS } });
  await expect(page.locator('.gh-kbadge')).toHaveText('2');
  await page.locator('.gh-week .gpl-task input').first().click();
  await expect(page.locator('.gh-kbadge')).toHaveText('1');
  await expect(page.locator('#home')).not.toHaveClass(/hide/);
});

test('Tippen auf die Kachel öffnet den Plan', async ({ page }) => {
  await openApp(page, { local: { gh2: PLANTS } });
  await page.locator('.gh-week .gh-wmore').click();
  await expect(page.locator('#woche-s')).not.toHaveClass(/hide/);
});

test('Leerer Garten zeigt "Erste Pflanze hinzufügen"', async ({ page }) => {
  await openApp(page, { local: { gh2: '[]' } });
  await expect(page.getByText('Erste Pflanze hinzufügen').first()).toBeVisible();
});

test('Fotos werden aus dem Browser-Speicher ausgelagert und bleiben sichtbar', async ({ page }) => {
  const plants = JSON.stringify([{ name: 'Tomate', diag: '', todos: [], img: JPG, at: Date.now() }]);
  await openApp(page, { local: { gh2: plants } });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('gh2'))).toContain('/ghimg/');
  expect(await page.evaluate(() => localStorage.getItem('gh2'))).not.toContain('data:image');
  await page.reload();
  await page.locator('#nav button', { hasText: 'Galerie' }).click();
  const img = page.locator('#gal-s img').first();
  await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  // Für die KI lässt sich das Foto wieder als Bild lesen
  const size = await page.evaluate(async () => { const p = JSON.parse(localStorage.getItem('gh2'))[0]; const b = await window.d2b(p.img); return b.size; });
  expect(size).toBeGreaterThan(100);
});

test('KI-Tageslimit zeigt eine verständliche Meldung', async ({ page }) => {
  await openApp(page, { ai: (r) => r.fulfill({ status: 429, body: '{"code":"daily"}', contentType: 'application/json' }) });
  const msg = await page.evaluate(() => window.claude.use('sample').then((s) => s('Hallo')).then(() => '', (e) => e.message));
  expect(msg).toContain('aufgebraucht');
});

test('Mit Konto: Anmelde-Token geht an den KI-Server', async ({ page }) => {
  let auth = null;
  await openApp(page, { user: { id: 'u1', email: 't@example.com' }, row: { gh2: PLANTS, _ts: { gh2: 5 } },
    ai: (r) => { auth = r.request().headers().authorization; return r.fulfill({ body: '{"text":"ok"}', contentType: 'application/json' }); } });
  await page.evaluate(() => window.claude.use('sample').then((s) => s('Hallo')));
  expect(auth).toMatch(/^Bearer /);
});

test('Abgleich: neuere Daten aus der Cloud werden übernommen', async ({ page }) => {
  const cloud = JSON.stringify([{ name: 'Aus der Cloud', diag: '', todos: [] }]);
  await openApp(page, { user: { id: 'u1', email: 't@example.com' }, row: { gh2: cloud, _ts: { gh2: 5000 } }, local: { gh2: PLANTS } });
  await expect.poll(() => page.evaluate(() => localStorage.getItem('gh2'))).toContain('Aus der Cloud');
});

test('Konto löschen: zweimal tippen, Fotos und Konto werden gelöscht', async ({ page }) => {
  // Gleiche Daten lokal und in der Cloud, damit der Abgleich die Seite nicht neu lädt
  await openApp(page, { user: { id: 'u1', email: 't@example.com' }, row: { gh2: PLANTS, _ts: { gh2: 5 } }, local: { gh2: PLANTS }, files: { 'u1/a.jpg': 1, 'u1/b.jpg': 1 } });
  page.on('dialog', (d) => d.accept());
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Konto löschen').click());
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('endgültig')).click());
  // Nach dem Löschen lädt die App neu; den gespeicherten Zustand der Attrappe danach lesen
  const read = () => page.evaluate(() => window.__SB).catch(() => ({}));
  await expect.poll(async () => (await read()).rpc, { timeout: 10000 }).toBe('delete_my_account');
  await expect.poll(async () => (await read()).removed, { timeout: 10000 }).toBe(2);
});

test('Datenschutz, Impressum und Konto-löschen-Seite sind erreichbar', async ({ page }) => {
  await openApp(page);
  for (const [p, t] of [['/datenschutz.html', 'Datenschutzerklärung'], ['/impressum.html', 'Impressum'], ['/konto-loeschen.html', 'Konto löschen']]) {
    await page.goto(BASE + p.slice(1));
    await expect(page.locator('h1')).toHaveText(t);
  }
});

test('Unerwartete Fehler werden an /api/log gemeldet', async ({ page }) => {
  const logs = [];
  await openApp(page);
  await page.route('**/api/log', (r) => { logs.push(r.request().postData()); return r.fulfill({ status: 204 }); });
  await page.evaluate(() => setTimeout(() => { throw new Error('Absichtlicher Testfehler'); }, 0));
  await expect.poll(() => logs.join('')).toContain('Absichtlicher Testfehler');
});

test('Englisch: feste Texte sind sofort übersetzt, ohne KI', async ({ page }) => {
  let aiCalls = 0;
  await openApp(page, { local: { gl: 'en', gh2: PLANTS }, ai: (r) => { aiCalls++; return r.fulfill({ status: 503, body: '{}' }); } });
  await expect(page.locator('.gh-ktip small')).toHaveText('Tip of the week');
  await expect(page.locator('#nav button').nth(2)).toHaveText('Home');
  await expect(page.locator('.gh-week .gh-wmore')).toHaveText('All tasks →');
});

test('Startseite: Einkaufszettel zählt offene Sachen sofort mit', async ({ page }) => {
  await openApp(page, { local: { gh2: PLANTS, gs: JSON.stringify([{ t: 'Erde', done: false }, { t: 'Schere', done: false }]) } });
  await expect(page.locator('.gh-shop small')).toHaveText('2 offen');
  await page.evaluate(() => { window.shop[0].done = true; window.saveX(); });
  await expect(page.locator('.gh-shop small')).toHaveText('1 offen');
  await page.locator('.gh-shop').click();
  await expect(page.locator('#shop-s')).not.toHaveClass(/hide/);
});

test('Startseite: abgehakte Aufgabe bleibt stehen, bis man die Seite verlässt', async ({ page }) => {
  await openApp(page, { local: { gh2: PLANTS } });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('gh2'))[0].todos[0].done);
  const rows = page.locator('.gh-week .gpl-task');
  await rows.first().locator('input').click();
  await page.waitForTimeout(700);
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveClass(/done/);
  expect(await saved()).toBe(true);
  // Vertippt: noch einmal tippen macht es rückgängig
  await rows.first().locator('input').click();
  await expect(rows.first()).not.toHaveClass(/done/);
  await expect(page.locator('.gh-kbadge')).toHaveText('2');
  expect(await saved()).toBe(false);
  // Seite wechseln: jetzt verschwindet sie
  await rows.first().locator('input').click();
  await page.locator('#nav button', { hasText: 'Chat' }).click();
  await page.locator('#nav button', { hasText: 'Start' }).click();
  await expect(rows).toHaveCount(1);
  // Neu laden: ebenso
  await rows.first().locator('input').click();
  await page.reload();
  await expect(page.locator('.gh-wdone')).toHaveText('Alles erledigt. Gut gemacht!');
});

test('Plan: abgehakte überfällige Aufgabe bleibt stehen, bis man die Seite verlässt', async ({ page }) => {
  const gt = JSON.stringify([{ t: 'Zaun streichen', done: false, dd: '2026-01-05', due: '2026-01-05' }]);
  await openApp(page, { local: { gh2: '[]', gt } });
  const plan = page.locator('#nav button', { hasText: 'Plan' });
  await plan.click();
  const task = page.locator('#plan2 .card label', { hasText: 'Zaun streichen' });
  await task.locator('input').click();
  await expect(task.locator('input')).toBeChecked();
  await task.locator('input').click();
  await expect(task.locator('input')).not.toBeChecked();
  await task.locator('input').click();
  await page.locator('#nav button', { hasText: 'Chat' }).click();
  await plan.click();
  await expect(task).toHaveCount(0);
});

test('Startseite: erste Pflanze anlegen, Name in der Begrüßung', async ({ page }) => {
  await openApp(page, { local: { gh2: '[]' } });
  await page.locator('.gh-first button').click();
  await page.getByPlaceholder('Name, z. B. Tomate oder Monstera').fill('Tomate');
  await page.getByRole('button', { name: 'Weiter', exact: true }).click();
  await page.getByRole('button', { name: 'Weiß ich noch nicht' }).click();
  await expect(page.locator('.gh-first')).toHaveCount(0);
  await page.locator('#gear').click();
  await page.locator('#sName').fill('Klaus');
  await page.locator('#nav button', { hasText: 'Start' }).click();
  await expect(page.locator('#home h1')).toContainText(', Klaus!');
});

test('Startseite: Gartenplan und Foto-Auswahl öffnen sich', async ({ page }) => {
  await openApp(page, { local: { gh2: PLANTS } });
  const chooser = page.waitForEvent('filechooser');
  await page.locator('.tile', { hasText: 'Foto machen' }).click();
  await chooser;
  await page.locator('.gh-plan').click();
  await expect(page.locator('#garten-s')).toHaveClass(/gv-map/);
});

const openShop = async (page, opts) => { const errors = await openApp(page, opts); await page.locator('.tile.gh-shop').click(); return errors; };
const SHOP = JSON.stringify([{ t: 'Erde', done: false }, { t: 'Schere', done: true, src: 'foto' }]);
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('gs')));

test('Einkaufszettel: aufschreiben, abhaken, Doppeltes erkennen', async ({ page }) => {
  const errors = await openShop(page, { local: { gs: '[]' } });
  const input = page.locator('#shop-s input');
  await input.fill('tomaten');
  await input.press('Enter');
  await expect(page.locator('.zrow')).toHaveText(['Tomaten✕']);
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await input.fill('die Tomate');
  await page.getByRole('button', { name: 'Aufschreiben', exact: true }).click();
  await expect(page.getByText('Steht schon auf dem Zettel')).toBeVisible();
  await page.locator('.znote', { hasText: 'Dünger' }).click();
  await expect(page.locator('.zfoot')).toHaveText('2 Sachen fehlen noch');
  await page.locator('.zrow').first().click();
  await expect(page.locator('.zrow').first()).toHaveClass(/done/);
  await expect(page.locator('.zfoot')).toHaveText('1 Sache fehlt noch');
  expect(await saved(page)).toEqual([{ t: 'Tomaten', done: true }, { t: 'Dünger', done: false }]);
  expect(errors).toEqual([]);
});

test('Einkaufszettel: entfernen erst beim zweiten Tippen', async ({ page }) => {
  await openShop(page, { local: { gs: SHOP } });
  await expect(page.locator('.zsrc')).toHaveText('📷 aus dem Foto-Check');
  const del = page.locator('.zrow').first().locator('.zdel');
  await del.click();
  await expect(del).toHaveText('weg?');
  await expect(page.locator('.zrow')).toHaveCount(2);
  await del.click();
  await expect(page.locator('.zrow')).toHaveCount(1);
  await page.getByText('🧹 Erledigtes abreißen').click();
  await page.getByText('Wirklich entfernen?').click();
  await expect(page.locator('.zrow')).toHaveCount(0);
  expect(await saved(page)).toEqual([]);
});

test('Einkaufszettel: Eintrag aus dem Chat lässt sich rückgängig machen', async ({ page }) => {
  await openShop(page, { local: { gs: SHOP } });
  await page.evaluate(() => { window.r1 = window.GH_SHOP.add('Mulch', 'chat'); window.r2 = window.GH_SHOP.add('Scheren', 'chat'); });
  await expect(page.locator('.zrow')).toHaveCount(3);
  await expect(page.locator('.zrow.done')).toHaveCount(0);
  await page.evaluate(() => { window.r1.undo(); window.r2.undo(); });
  expect(await saved(page)).toEqual(JSON.parse(SHOP));
  await expect(page.locator('.zrow')).toHaveCount(2);
});

test('Einkaufszettel auf Englisch, ohne KI', async ({ page }) => {
  let aiCalls = 0;
  await openShop(page, { local: { gl: 'en', gh2: '[]', gs: SHOP }, ai: (r) => { aiCalls++; return r.fulfill({ status: 503, body: '{}' }); } });
  await expect(page.locator('.zhead h1')).toHaveText('Shopping list');
  await expect(page.locator('.zfoot')).toHaveText('1 item still missing');
  await expect(page.locator('.zsrc')).toHaveText('📷 from the photo check');
  await expect(page.locator('#shop-s input')).toHaveAttribute('placeholder', 'Add something else …');
});
