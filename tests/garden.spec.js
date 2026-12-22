// Garten: Liste, Plan von Garten und Wohnung, Pflanze hinzufügen, Pflegepläne
const { test, expect } = require('playwright/test');
const { openApp, JPG } = require('./helpers.js');

test.use({ contextOptions: { reducedMotion: 'reduce' } }); // Pflanzen wachsen sonst erst und sind so lange schwer zu treffen

const GARDEN = {
  gb: '["Hochbeet","🏠 Bad"]',
  gh2: JSON.stringify([
    { name: 'Tomate', diag: '', at: 1, bed: 'Hochbeet', todos: [{ t: 'Ausgeizen', done: false }], cal2: [] },
    { name: 'Lavendel', diag: '', at: 2, bed: '', todos: [], cal2: [] }
  ])
};
const read = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const garden = (page) => page.locator('#garten-s');
async function openGarden(page, view = 'liste', opts = {}) {
  const errors = await openApp(page, { ...opts, local: { ...GARDEN, gview: view, ...opts.local } });
  await page.locator('#nav button', { hasText: 'Garten' }).click();
  return errors;
}
// Punkt im Plan in Metern auf den Bildschirm umrechnen
const onScreen = (page, x, y) => page.locator('.gpl-svg').evaluate((svg, [px, py]) => {
  const p = new DOMPoint(px, py).matrixTransform(svg.getScreenCTM());
  return [p.x, p.y];
}, [x, y]);
async function drag(page, from, to) {
  await page.mouse.move(...await onScreen(page, ...from));
  await page.mouse.down();
  await page.mouse.move(...await onScreen(page, ...to), { steps: 5 });
  await page.mouse.up();
}
const button = (page, name) => garden(page).getByRole('button', { name, exact: true });
const planItems = async (page, scene, type) => (await read(page, 'gmap'))[scene].items.filter((i) => i.t === type);

test('Garten-Liste: aufklappen, abhaken, Beet wechseln, Pflanze und Beet entfernen', async ({ page }) => {
  const errors = await openGarden(page);
  await garden(page).getByText('Hochbeet · 1 Pflanze').click();
  await garden(page).locator('.card').getByRole('checkbox').check();
  await expect(garden(page).getByText('Alle Aufgaben (1 von 1 erledigt)')).toBeVisible();
  expect((await read(page, 'gh2'))[0].todos[0].done).toBe(true);

  await button(page, 'Mehr ▾').click();
  await garden(page).locator('select').selectOption('🏠 Bad');
  await expect(garden(page).getByText('Noch keine Pflanzen in diesem Beet.')).toBeVisible();
  await garden(page).getByText('🏠 Bad · 1 Pflanze').click();
  await button(page, 'Entfernen').click();
  await button(page, 'Wirklich entfernen?').click();
  expect((await read(page, 'gh2')).map((p) => p.name)).toEqual(['Lavendel']);

  await button(page, 'Beet entfernen').click();
  await button(page, 'Wirklich? Pflanzen bleiben erhalten').click();
  expect(await read(page, 'gb')).toEqual(['🏠 Bad']);
  expect(errors).toEqual([]);
});

test('Gartenplan: Pflanze ins Beet und wieder hinaus ziehen', async ({ page }) => {
  const errors = await openGarden(page, 'garten');
  await garden(page).locator('.gpl-chip', { hasText: 'Lavendel' }).click();
  const [bed] = await planItems(page, 'out', 'bed');
  await page.mouse.click(...await onScreen(page, 7, 6));
  expect((await read(page, 'gh2'))[1].bed).toBe('');
  const lavender = async () => (await planItems(page, 'out', 'pl')).find((i) => i.pid === '2');
  let item = await lavender();
  await drag(page, [item.x + item.w / 2, item.y + item.h * 0.8], [bed.x + bed.w / 2, bed.y + bed.h - 0.5]);
  expect((await read(page, 'gh2'))[1].bed).toBe('Hochbeet');
  item = await lavender();
  await drag(page, [item.x + item.w / 2, item.y + item.h * 0.8], [8, 5]);
  expect((await read(page, 'gh2'))[1].bed).toBe('');
  expect(errors).toEqual([]);
});

test('Gartenplan: Beet verschieben nimmt Pflanzen mit, umbenennen und entfernen', async ({ page }) => {
  await openGarden(page, 'garten');
  await expect(garden(page).locator('.gpl-it')).toHaveCount(2);
  const [bed] = await planItems(page, 'out', 'bed');
  const [plant] = await planItems(page, 'out', 'pl');
  await drag(page, [bed.x + 0.15, bed.y + 0.15], [bed.x + 2.15, bed.y + 3.15]);
  const [movedBed] = await planItems(page, 'out', 'bed');
  const [movedPlant] = await planItems(page, 'out', 'pl');
  expect(movedBed.y - bed.y).toBeCloseTo(3, 1);
  expect(movedPlant.y - plant.y).toBeCloseTo(movedBed.y - bed.y, 5);

  await button(page, 'Umbenennen').click();
  await page.locator('.gpl-sheet input').fill('Hochbeet'); // gleicher Name: nichts ändert sich
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  expect((await read(page, 'gb'))[0]).toBe('Hochbeet');
  await button(page, 'Umbenennen').click();
  await page.locator('.gpl-sheet input').fill('Tomatenbeet');
  await page.keyboard.press('Enter');
  expect((await read(page, 'gb'))[0]).toBe('Tomatenbeet');
  expect((await read(page, 'gh2'))[0].bed).toBe('Tomatenbeet');

  await button(page, 'Entfernen').click();
  await button(page, 'Wirklich?').click();
  await expect(garden(page).locator('.gpl-it')).toHaveCount(0);
  expect((await read(page, 'gh2')).map((p) => p.bed)).toEqual(['', '']);
});

test('Gartenplan: Größe ziehen, Gegenstand drehen, Plangröße ändern', async ({ page }) => {
  await openGarden(page, 'garten', { local: { gpro: '1' } });
  await button(page, '+ Objekt').click();
  await page.locator('.gpl-pk', { hasText: 'Terrasse' }).click();
  await page.mouse.click(...await onScreen(page, 5, 5));
  const terrace = async () => (await planItems(page, 'out', 'obj'))[0];
  expect(await terrace()).toMatchObject({ w: 3, h: 2.5 });
  await button(page, 'Drehen').click();
  let item = await terrace();
  expect(item).toMatchObject({ w: 2.5, h: 3, r: 90 });
  await drag(page, [item.x + item.w, item.y + item.h], [item.x + item.w + 1, item.y + item.h - 1]);
  item = await terrace();
  expect([item.w, item.h]).toEqual([3.5, 2]);
  await button(page, 'Fertig').click();
  await button(page, 'Plangröße').click();
  await page.locator('.gpl-size input').first().fill('20');
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.locator('.gpl-svg')).toHaveAttribute('viewBox', '0 0 20 8');
});

test('Wohnung: Raum wird eingerichtet, Raum und Wand zeichnen, Wand entfernen', async ({ page }) => {
  const errors = await openGarden(page, 'wohnung', { local: { gpro: '1' } });
  await button(page, '+ Raum').click();
  await page.locator('.gpl-sheet .gpl-chip', { hasText: 'Küche' }).click();
  expect(await read(page, 'gb')).toContain('🏠 Küche');
  expect((await planItems(page, 'in', 'furn')).map((i) => i.k)).toContain('herd');
  await button(page, 'Fertig').click();

  await button(page, 'Raum ziehen').click();
  await drag(page, [5, 6], [8, 9]);
  await page.locator('.gpl-sheet input').fill('werkstatt');
  await page.keyboard.press('Enter');
  const drawn = (await planItems(page, 'in', 'room')).find((i) => i.name === '🏠 Werkstatt');
  expect(drawn).toMatchObject({ x: 5, y: 6, w: 3, h: 3 });
  await button(page, 'Fertig').click();

  await button(page, 'Wand ziehen').click();
  await drag(page, [1, 7], [4, 7.2]);
  await button(page, 'Fertig mit Wänden').click();
  expect((await read(page, 'gmap')).in.walls).toContainEqual([1, 7, 4, 7]);
  await page.mouse.click(...await onScreen(page, 2.5, 7));
  await button(page, 'Entfernen').click();
  expect((await read(page, 'gmap')).in.walls).toHaveLength(4);
  expect(errors).toEqual([]);
});

const PLAN = { prioritaet: 3, aufgaben: [{ woche: 1, text: 'Gut angießen', prioritaet: 3, aufwand: 1 }] };
// Zählt die Fragen nach einem Pflegeplan
function fakeAI(photoAnswer) {
  const asked = [];
  const ai = (route) => {
    const body = route.request().postData();
    const isPlan = body.includes('Erstelle einen Pflegeplan');
    if (isPlan) asked.push(body);
    route.fulfill({ body: JSON.stringify({ data: isPlan ? PLAN : photoAnswer }), contentType: 'application/json' });
  };
  return { ai, asked };
}

test('Pflanze mit neuem Raum hinzufügen: genau ein Pflegeplan, passend für drinnen', async ({ page }) => {
  const { ai, asked } = fakeAI();
  await openGarden(page, 'liste', { ai });
  await button(page, '+ Pflanze hinzufügen').click();
  await page.getByPlaceholder('Name, z. B. Tomate oder Monstera').fill('monstera');
  await page.getByRole('button', { name: 'Weiter', exact: true }).click();
  await page.getByRole('button', { name: '+ Neuer Raum' }).click();
  await page.getByPlaceholder('z. B. Wohnzimmer').fill('büro');
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(garden(page).getByText('🏠 Büro · 1 Pflanze')).toBeVisible();
  await expect(garden(page).getByText('Gut angießen').first()).toBeVisible();
  await page.waitForTimeout(300);
  expect(asked).toHaveLength(1);
  expect(asked[0]).toContain('Zimmerpflanze');
  const plant = (await read(page, 'gh2')).at(-1);
  expect(plant).toMatchObject({ name: 'Monstera', bed: '🏠 Büro', pri: 3 });
});

test('Foto-Check: Pflanze landet im Garten, mit genau einem Pflegeplan', async ({ page }) => {
  const { ai, asked } = fakeAI({ pflanze: 'Rose', diagnose: 'Mehltau', sicherheit: 80, schritte: ['Blätter abschneiden'], mittel: ['Schere'] });
  const errors = await openApp(page, { ai, local: GARDEN });
  await page.locator('#foto').setInputFiles({ name: 'rose.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(JPG.split(',')[1], 'base64') });
  await page.locator('#bSave').click();
  await expect(garden(page).getByText('Ohne Beet · 2 Pflanzen')).toBeVisible();
  await expect.poll(async () => (await read(page, 'gh2')).at(-1).cal2?.length).toBe(1);
  await page.waitForTimeout(300);
  expect(asked).toHaveLength(1);
  expect((await read(page, 'gs')).map((x) => x.t)).toEqual(['Schere']);
  expect(errors).toEqual([]);
});

test('Plan: „Details“ öffnet die Pflanze in der Liste', async ({ page }) => {
  await openGarden(page, 'garten');
  const [plant] = await planItems(page, 'out', 'pl');
  await page.mouse.click(...await onScreen(page, plant.x + plant.w / 2, plant.y + plant.h / 2));
  await button(page, 'Details').click();
  await expect(garden(page).locator('.card', { hasText: 'Tomate' }).getByRole('button', { name: 'Weniger ▴' })).toBeVisible();
});
