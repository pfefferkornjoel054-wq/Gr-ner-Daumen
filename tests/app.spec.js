// Kernabläufe der App. Start: npx playwright test
const { test, expect } = require('playwright/test');
const { openApp, PLANTS, JPG, BASE } = require('./helpers');

test('Startseite lädt ohne Fehler, Leiste mit Start in der Mitte', async ({ page }) => {
  const errors = await openApp(page, { local: { gh2: PLANTS } });
  await expect(page.locator('#nav button')).toHaveText(['Garten', 'Plan', 'Start', 'Chat', 'Galerie']);
  await expect(page.locator('#nav button').nth(2)).toHaveClass(/on/);
  await expect(page.locator('.gh-plants')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Startseite: Aufgaben der gewählten Pflanze, Abhaken lässt die Startseite offen', async ({ page }) => {
  const gt = JSON.stringify([{ t: 'Zaun streichen', done: false }]);
  await openApp(page, { local: { gh2: PLANTS, gt } });
  const cards = page.locator('.gh-pcard');
  await expect(cards.locator('.name')).toHaveText(['Tomate', 'Rosen', 'Eigene Aufgaben']);
  await expect(page.locator('.gh-week .gpl-task')).toHaveText(['Tomaten ausgeizen']);
  await cards.nth(1).click();
  await expect(page.locator('.gh-week .gpl-task')).toHaveText(['Rosen düngen']);
  await expect(page.locator('.gh-kbadge')).toHaveText('1');
  await page.locator('.gh-week .gpl-task input').click();
  await expect(page.locator('.gh-kbadge')).toHaveText('');
  await expect(cards.nth(1)).toContainText('✓');
  await cards.nth(2).click();
  await expect(page.locator('.gh-week .gpl-task')).toHaveText(['Zaun streichen']);
  await expect(page.locator('#home')).not.toHaveClass(/hide/);
});

test('„Alle Aufgaben“ öffnet den Plan', async ({ page }) => {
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
  for (const [p, t] of [['/datenschutz.html', 'Datenschutzerklärung'], ['/impressum.html', 'Impressum'], ['/konto-loeschen.html', 'Konto löschen'], ['/nutzungsbedingungen.html', 'Nutzungsbedingungen']]) {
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
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveClass(/done/);
  expect(await saved()).toBe(true);
  // Vertippt: noch einmal tippen macht es rückgängig
  await rows.first().locator('input').click();
  await expect(rows.first()).not.toHaveClass(/done/);
  await expect(page.locator('.gh-kbadge')).toHaveText('1');
  expect(await saved()).toBe(false);
  // Seite wechseln: jetzt verschwindet sie
  await rows.first().locator('input').click();
  await page.locator('#nav button', { hasText: 'Chat' }).click();
  await page.locator('#nav button', { hasText: 'Start' }).click();
  await expect(rows).toHaveText(['Rosen düngen']);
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
  await expect(page.locator('#topbar').getByRole('heading')).toContainText(', Klaus!');
});

test('Startseite: Gartenplan und Foto-Auswahl öffnen sich', async ({ page }) => {
  await openApp(page, { local: { gh2: PLANTS } });
  const chooser = page.waitForEvent('filechooser');
  await page.locator('.tile', { hasText: 'Foto machen' }).click();
  await chooser;
  await page.locator('.gh-plan').click();
  await expect(page.locator('#garten-s .gpl-svg')).toBeVisible();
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

test('Einkaufszettel auf Englisch, ohne KI', async ({ page }) => {
  let aiCalls = 0;
  await openShop(page, { local: { gl: 'en', gh2: '[]', gs: SHOP }, ai: (r) => { aiCalls++; return r.fulfill({ status: 503, body: '{}' }); } });
  await expect(page.locator('.zhead h1')).toHaveText('Shopping list');
  await expect(page.locator('.zfoot')).toHaveText('1 item still missing');
  await expect(page.locator('.zsrc')).toHaveText('📷 from the photo check');
  await expect(page.locator('#shop-s input')).toHaveAttribute('placeholder', 'Add something else …');
});

const reply = (body) => (r) => r.fulfill({ body: JSON.stringify(body), contentType: 'application/json' });
const chatTab = (page) => page.locator('#nav button').nth(3);
async function askChat(page, text) {
  await page.locator('#cq').fill(text);
  await page.locator('#cSend').click();
}

test('Chat: Frage, Antwort, Verlauf und Löschen', async ({ page }) => {
  const sent = [];
  const errors = await openApp(page, { local: { gh2: PLANTS }, ai: (r) => { const b = r.request().postDataJSON(); if (b.actions) sent.push(b); return reply({ text: '**Gießen** Sie morgens.' })(r); } });
  await chatTab(page).click();
  await askChat(page, 'Wann gießen?');
  await expect(page.locator('.cb')).toHaveText(['Wann gießen?', 'Gießen Sie morgens.']);
  await expect(page.locator('#cq')).toHaveValue('');
  await page.getByText('➕ Mehr Details').click();
  await expect(page.locator('.cb.a:not(.dots)')).toHaveCount(2); // die Antwort, nicht nur die Wartepunkte
  await expect(page.locator('.cb')).toHaveCount(4);
  expect(sent[0].system).toContain('Pflanzen: Tomate (ohne Beet), Rosen (ohne Beet)');
  expect(sent[0].history).toEqual([]);
  expect(sent[1].history).toEqual([{ role: 'user', content: 'Wann gießen?' }, { role: 'assistant', content: 'Gießen Sie morgens.' }]);
  await page.reload();
  await chatTab(page).click();
  await page.getByText('🕘 Verlauf').click();
  await expect(page.locator('#ask-s .card')).toContainText('2 Fragen');
  await page.getByRole('button', { name: 'Öffnen' }).click();
  await expect(page.locator('.cb')).toHaveCount(4);
  await page.getByText('🕘 Verlauf').click();
  await page.locator('#ask-s .card').getByText('Löschen').click();
  await page.getByText('Wirklich löschen?').click();
  await expect(page.getByText('Noch keine Chats.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Chat trägt Pflanze, Beet, Aufgabe und Einkauf ein und macht es rückgängig', async ({ page }) => {
  const actions = { beete: ['Hochbeet'], pflanzen: [{ name: 'karotten', beet: 'Hochbeet' }, { name: 'Tomaten' }], aufgaben: [{ text: 'Karotten vereinzeln', pflanze: 'Karotte', datum: '2027-03-01' }], einkauf: ['Mulch', 'Scheren'] };
  await openApp(page, { local: { gh2: PLANTS, gs: SHOP }, ai: (r) => reply(r.request().postDataJSON().actions ? { text: 'Gern.', actions } : { data: {} })(r) });
  const data = () => page.evaluate(() => ({ plants: JSON.parse(localStorage.getItem('gh2')).map((p) => [p.name, p.bed || '', p.todos.length]), beds: JSON.parse(localStorage.getItem('gb')), shop: JSON.parse(localStorage.getItem('gs')) }));
  await chatTab(page).click();
  await askChat(page, 'Ich habe Karotten im Hochbeet');
  await expect(page.locator('.cb.n')).toContainText('Pflanze „Karotten“ im Beet „Hochbeet“ eingetragen');
  await expect(page.locator('.cb.n')).toContainText('Schon vorhanden: Tomate');
  let d = await data();
  expect(d.beds).toEqual(['Hochbeet']);
  expect(d.plants).toEqual([['Tomate', '', 1], ['Rosen', '', 1], ['Karotten', 'Hochbeet', 1]]);
  expect(d.shop.map((x) => [x.t, x.done])).toEqual([['Erde', false], ['Schere', false], ['Mulch', false]]);
  await page.getByText('↩ Rückgängig').click();
  await expect(page.locator('.cb.n')).toHaveText('↩ Rückgängig gemacht.');
  d = await data();
  expect(d.beds).toEqual([]);
  expect(d.plants).toEqual([['Tomate', '', 1], ['Rosen', '', 1]]);
  expect(d.shop).toEqual(JSON.parse(SHOP));
});

test('Chat: bei einem Fehler steht die Frage wieder im Feld', async ({ page }) => {
  await openApp(page, { local: { gh2: '[]' } });
  await chatTab(page).click();
  await askChat(page, 'Hilft Mulch?');
  await expect(page.locator('#cstat')).toContainText('Das hat nicht geklappt.');
  await expect(page.locator('#cq')).toHaveValue('Hilft Mulch?');
  await expect(page.locator('.cb')).toHaveCount(1);
  expect(await page.evaluate(() => localStorage.getItem('gchat'))).toBeNull();
});

test('Chat: gesprochene Frage wird gesendet und die Antwort vorgelesen', async ({ page }) => {
  await page.addInitScript(() => {
    window.webkitSpeechRecognition = window.SpeechRecognition = class {
      start() { window.__rec = this; this.onstart(); }
      stop() { this.onend(); }
      abort() { this.onerror({ error: 'aborted' }); this.onend(); }
    };
  });
  await openApp(page, { local: { gh2: '[]' }, ai: reply({ text: 'Ja, gern.' }) });
  await page.evaluate(() => { window.speak = (t) => { window.__spoken = t; }; });
  await chatTab(page).click();
  await page.locator('#cMic').click();
  await expect(page.locator('#cstat')).toContainText('Ich höre zu');
  await page.locator('#cMic').click();
  await expect(page.locator('#cstat')).toContainText('Ich habe nichts gehört.');
  await page.locator('#cMic').click();
  await page.evaluate(() => { window.__rec.onresult({ results: [[{ transcript: 'Hilft Kaffee' }]] }); window.__rec.onend(); });
  await expect(page.locator('.cb')).toHaveText(['Hilft Kaffee', 'Ja, gern.']);
  expect(await page.evaluate(() => window.__spoken)).toBe('Ja, gern.');
  // Seite verlassen beendet das Zuhören
  await page.locator('#cMic').click();
  await page.locator('#nav button').nth(2).click();
  await chatTab(page).click();
  await expect(page.locator('#cMic')).not.toHaveClass(/on/);
});

const chatEntry = (einkauf) => (route) => route.fulfill({
  body: JSON.stringify({ text: '', truncated: false, actions: { beete: [], pflanzen: [], aufgaben: [], einkauf } }), contentType: 'application/json' });

test('Zwei Fenster: ein Eintrag aus dem Chat geht im anderen Fenster nicht verloren', async ({ context }) => {
  const other = await context.newPage(), page = await context.newPage();
  for (const p of [other, page]) await openApp(p, { local: { gh2: '[]', gs: '[]' }, ai: chatEntry(['Blumenerde']) });
  await chatTab(page).click();
  await askChat(page, 'Setz Blumenerde auf den Einkaufszettel');
  await expect(page.locator('.cb.n')).toContainText('Eingetragen');
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('gs')).map((x) => x.t));
  // Das andere Fenster kennt den Eintrag noch nicht und darf ihn beim Sichern nicht überschreiben
  await other.evaluate(() => { window.shop.push({ t: 'Dünger', done: false }); window.saveX(); });
  expect(await saved()).toEqual(['Blumenerde']);
  // Danach lädt es von selbst den neuen Stand
  await expect.poll(() => other.evaluate(() => (window.shop || []).map((x) => x.t)).catch(() => null)).toEqual(['Blumenerde']);
  await other.evaluate(() => { window.shop.push({ t: 'Dünger', done: false }); window.saveX(); });
  expect(await saved()).toEqual(['Blumenerde', 'Dünger']);
  // Beim Zurückkehren holt sich das erste Fenster den neuen Stand
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect.poll(() => page.evaluate(() => (window.shop || []).length).catch(() => null)).toBe(2);
});

test('Chat: sagt nicht „eingetragen“, wenn es schon auf dem Zettel steht', async ({ page }) => {
  await openApp(page, { local: { gh2: '[]', gs: '[{"t":"Blumenerde","done":false}]' }, ai: chatEntry(['Blumenerde']) });
  await chatTab(page).click();
  await askChat(page, 'Setz Blumenerde auf den Einkaufszettel');
  await expect(page.locator('.cb.n')).toContainText('Das gibt es schon');
  await expect(page.locator('#cbox')).toContainText('Das ist schon eingetragen.');
  await expect(page.locator('#cbox')).not.toContainText('Ich habe das für Sie eingetragen.');
  await page.locator('.cb.n button').click();
  await expect(page.locator('.zrow')).toHaveCount(1);
});

// Mittwoch, 6. Mai 2026
const openPlan = async (page, opts) => {
  await page.clock.setFixedTime(new Date('2026-05-06T10:00:00'));
  const errors = await openApp(page, opts);
  await page.locator('#nav button', { hasText: 'Plan' }).click();
  return errors;
};
const stored = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const planTask = (page, text) => page.locator('#pn .task', { hasText: text });
const dayButton = (page, n) => page.locator('#woche-s .dc:not(.out)').filter({ hasText: new RegExp(`^${n}$`) });

test('Plan: eigene Aufgabe anlegen, verschieben und löschen', async ({ page }) => {
  const errors = await openPlan(page, { local: { gh2: '[]', gpro: '1' } });
  await expect(page.locator('#pn')).toContainText('An diesem Tag steht nichts an.');
  await dayButton(page, 8).click();
  await page.locator('#pn .add').click();
  await page.getByPlaceholder('Aufgabe, z. B. Neues Beet bauen').fill('Zaun streichen');
  await page.locator('.new-task select').first().selectOption('3');
  await page.locator('.new-task .submit').click();
  await expect(planTask(page, 'Zaun streichen')).toBeVisible();
  await expect(dayButton(page, 8).locator('.dd i')).toHaveCount(1);
  expect(await stored(page, 'gt')).toEqual([{ t: 'Zaun streichen', pri: 3, eff: 2, dd: '2026-05-08', due: '2026-05-08' }]);
  await planTask(page, 'Zaun streichen').locator('.more').click();
  await planTask(page, 'Zaun streichen').locator('input[type=date]').first().fill('2026-06-10');
  await expect(page.locator('#woche-s .head')).toContainText('Juni 2026');
  await expect(dayButton(page, 10)).toHaveClass(/sel/);
  await planTask(page, 'Zaun streichen').getByRole('button', { name: 'Löschen' }).click();
  await expect(planTask(page, 'Zaun streichen')).toHaveCount(1);
  await planTask(page, 'Zaun streichen').getByRole('button', { name: 'Wirklich?' }).click();
  await expect(planTask(page, 'Zaun streichen')).toHaveCount(0);
  expect(await stored(page, 'gt')).toEqual([]);
  expect(errors).toEqual([]);
});

test('Plan: freie Tage bleiben frei, Wochen überspringen rückt den Pflegeplan vor', async ({ page }) => {
  const cal2 = [{ t: 'Gießen', wk: 0, done: false }, { t: 'Düngen', wk: 1, done: false }, { t: 'Schneiden', wk: 2, done: false }];
  await openPlan(page, { local: { gpro: '1', gh2: JSON.stringify([{ name: 'Tomate', diag: '', todos: [], cs: '2026-05-04', cal2 }]) } });
  const days = async () => (await stored(page, 'gh2'))[0].cal2.map((t) => [t.t, t.wk, t.dd]);
  expect(await days()).toEqual([['Gießen', 0, '2026-05-06'], ['Düngen', 1, '2026-05-11'], ['Schneiden', 2, '2026-05-18']]);
  await page.getByRole('button', { name: '🌴 Frei & Pläne' }).click();
  await page.locator('.freedays').getByRole('button', { name: 'Mo', exact: true }).click();
  await page.locator('.freedays').getByRole('button', { name: 'Mi', exact: true }).click();
  expect(await days()).toEqual([['Gießen', 0, '2026-05-07'], ['Düngen', 1, '2026-05-12'], ['Schneiden', 2, '2026-05-19']]);
  const skip = page.locator('.free-panel button', { hasText: '⏭ 11. Mai' });
  await skip.click();
  await page.locator('.free-panel').getByRole('button', { name: 'Wirklich?' }).click();
  expect(await days()).toEqual([['Gießen', 0, '2026-05-07'], ['Schneiden', 1, '2026-05-12']]);
});

test('Plan: letzte Aufgabe der Woche bringt genau einen Wochenstern', async ({ page }) => {
  const gt = JSON.stringify([{ t: 'Rasen mähen', done: false, dd: '2026-05-06', due: '2026-05-06' }]);
  await openPlan(page, { local: { gh2: '[]', gt } });
  const box = planTask(page, 'Rasen mähen').locator('input[type=checkbox]');
  await box.click();
  await expect(page.getByText('⭐ Wochenstern verdient!')).toBeVisible();
  await box.click();
  await box.click();
  expect(await page.evaluate(() => localStorage.getItem('gstar'))).toBe('1');
});

test('Plan: Wochenansicht, Blättern und Heute, auf Englisch ohne KI', async ({ page }) => {
  await openPlan(page, { local: { gh2: '[]', gl: 'en' } });
  await page.getByRole('button', { name: 'Week', exact: true }).click();
  await expect(page.locator('#woche-s .dc')).toHaveCount(7);
  await expect(page.locator('#woche-s .head')).toContainText('Week from 4 May');
  await page.getByRole('button', { name: '›' }).or(page.getByLabel('Weiterblättern')).first().click();
  await expect(page.locator('#woche-s .head')).toContainText('Week from 11 May');
  await page.getByRole('button', { name: 'Today' }).click();
  await expect(page.locator('#woche-s .dc.today')).toHaveClass(/sel/);
});

const OLD = Date.parse('2026-04-01T10:00:00');
const withPhotos = (...notes) => JSON.stringify([{ name: 'Tomate', diag: '', todos: [], cal2: [{ t: 'Gießen', wk: 0, done: true }, { t: 'Düngen', wk: 1, done: false }], cs: '2026-05-04',
  fotos: notes.map((note, i) => ({ d: OLD + i * 10 * 864e5, img: JPG, note })) }]);
const openGallery = async (page, opts) => {
  const errors = await openApp(page, opts);
  await page.locator('#nav button').nth(4).click();
  return errors;
};

test('Galerie: neues Foto wird sofort gesichert und danach verglichen', async ({ page }) => {
  let answer;
  const errors = await openGallery(page, { local: { gh2: withPhotos('Alt') }, ai: (route) => { answer = () => route.fulfill({ body: '{"data":{"urteil":"besser","text":"Weiter so."}}', contentType: 'application/json' }); } });
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: '📷 Neues Foto von Tomate' }).click();
  await (await chooser).setFiles({ name: 'neu.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(JPG.split(',')[1], 'base64') });
  await expect(page.getByText('Ich speichere und vergleiche …')).toBeVisible();
  await expect.poll(async () => (await stored(page, 'gh2'))[0].fotos.length).toBe(2);
  await expect.poll(() => !!answer).toBe(true);
  await answer();
  await expect(page.locator('#gal-s .card', { hasText: 'Kontrolle 1' })).toContainText('besser: Weiter so.');
  expect((await stored(page, 'gh2'))[0].check).toBe('besser: Weiter so.');
  expect(errors).toEqual([]);
});

test('Galerie: Vorher und Nachher, Zeitraffer, Foto entfernen erst beim zweiten Tippen', async ({ page }) => {
  await openGallery(page, { local: { gh2: withPhotos('Eins', 'Zwei', 'Drei') } });
  await page.locator('#gal-s input[type=range]').fill('80');
  await expect(page.locator('.compare img').nth(1)).toHaveCSS('clip-path', 'inset(0px 0px 0px 80%)');
  await page.getByRole('button', { name: '▶ Zeitraffer abspielen' }).click();
  await expect(page.getByText('Tag 10')).toBeVisible();
  const second = page.locator('#gal-s .card', { hasText: 'Kontrolle 1' });
  await second.getByRole('button', { name: 'Foto entfernen' }).click();
  expect((await stored(page, 'gh2'))[0].fotos.length).toBe(3);
  await second.getByRole('button', { name: 'Wirklich entfernen?' }).click();
  expect((await stored(page, 'gh2'))[0].fotos.map((f) => f.note)).toEqual(['Eins', 'Drei']);
});

test('Galerie: Erfolge zeigen Stufe und Aufgaben je Pflanze', async ({ page }) => {
  await openGallery(page, { local: { gh2: withPhotos(), gstar: '5' } });
  await page.getByRole('button', { name: '🏆 Erfolge' }).click();
  await expect(page.locator('#gal-s')).toContainText('🌿 Hobbygärtner');
  await expect(page.locator('#gal-s')).toContainText('Noch 3 bis zur nächsten Stufe.');
  await expect(page.locator('.badge')).toContainText('1 von 2 Aufgaben erledigt');
  await page.locator('.badge').click();
  await expect(page.locator('.badge')).toContainText('⬜ Düngen');
});

const openSettings = async (page, opts) => {
  const errors = await openApp(page, opts);
  await page.locator('#gear').click();
  return errors;
};

test('Einstellungen: Auswahl wirkt sofort und bleibt gespeichert', async ({ page }) => {
  const errors = await openSettings(page, { local: { gpro: '1' } });
  const html = page.locator('html');
  await page.getByRole('button', { name: 'Dunkel' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: '💧 Blau' }).click();
  await page.locator('#sName').pressSequentially('Anna Maria');
  await expect(page.locator('#sName')).toHaveValue('Anna Maria');
  expect(await stored(page, 'gset')).toMatchObject({ theme: 'dark', col: 'b', name: 'Anna Maria' });
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.locator('#gear').click();
  await expect(page.getByRole('button', { name: 'Dunkel' })).toHaveClass(/on/);
  await expect(page.locator('#sName')).toHaveValue('Anna Maria');
  expect(errors).toEqual([]);
});

test('Einstellungen: Ort mit Vorschlag wählen', async ({ page }) => {
  await openSettings(page);
  await page.route('**/api/places**', (r) => r.fulfill({ body: JSON.stringify({ items: [{ main: 'Dornbirn', sub: 'Vorarlberg', label: 'Dornbirn, Vorarlberg' }] }), contentType: 'application/json' }));
  const place = page.getByPlaceholder('Ort oder Region, z. B. Dornbirn');
  await place.pressSequentially('Dorn');
  await page.locator('.regl button', { hasText: 'Dornbirn' }).click();
  await expect(place).toHaveValue('Dornbirn, Vorarlberg');
  expect((await stored(page, 'gset')).reg).toBe('Dornbirn, Vorarlberg');
  expect(await page.evaluate(() => window.GB)).toContain('Dornbirn, Vorarlberg');
});

test('Einstellungen: einfache Bedienung blendet Profi-Auswahl aus, Sprache und Konto sind da', async ({ page }) => {
  await openSettings(page);
  await expect(page.getByText('Schriftart')).toBeHidden();
  await expect(page.locator('#set-s')).toContainText('👤 Mein Konto');
  await expect(page.locator('#set-s').getByRole('button', { name: 'English' })).toBeVisible();
  await page.locator('.gh-mode', { hasText: 'Profi' }).click();
  await expect(page.getByText('Schriftart')).toBeVisible();
});

test('Einstellungen: „Alle Daten löschen“ leert wirklich alles, auch die Sicherung im Konto', async ({ page }) => {
  const local = { gh2: PLANTS, gb: '["Hochbeet"]', gs: '[{"t":"Erde","done":false}]', gt: '[{"t":"Zaun","done":false}]', gchat: '{"chats":[]}' };
  await openSettings(page, { user: { id: 'u1', email: 't@example.com' }, row: { ...local, _ts: { gh2: 5, gb: 5, gs: 5, gt: 5, gchat: 5 } }, local, files: { 'u1/a.jpg': 1 } });
  await page.getByRole('button', { name: 'Alle Daten löschen' }).click();
  expect(await stored(page, 'gb')).toEqual(['Hochbeet']);
  await page.getByRole('button', { name: 'Wirklich alles löschen? Noch einmal tippen' }).click();
  await expect(page.getByText('Alle Daten gelöscht ✔')).toBeVisible();
  const read = () => page.evaluate(() => window.__SB).catch(() => ({}));
  await expect.poll(async () => { const { row = {} } = await read(); return JSON.stringify([row.gb, row.gs, row.gt, row.gchat]) + (row.gh2 || '').includes('Tomate'); }).toBe('[null,null,null,null]false');
  expect((await read()).removed).toBe(1);
  await expect(page.locator('.gh-first')).toBeVisible();
});

test('Startseite: Begrüßung passt zur Tageszeit, auch auf Englisch', async ({ page }) => {
  const heading = page.locator('#topbar').getByRole('heading');
  await page.clock.setFixedTime(new Date('2026-12-22T08:00:00'));
  await openApp(page, { local: { gh2: PLANTS, gset: '{"name":"Klaus"}' } });
  await expect(heading).toHaveText('Guten Morgen, Klaus!');
  for (const [hour, text] of [[14, 'Guten Tag, Klaus!'], [19, 'Guten Abend, Klaus!']]) {
    await page.clock.setFixedTime(new Date(`2026-12-22T${hour}:00:00`));
    await page.evaluate(() => window.show('home'));
    await expect(heading).toHaveText(text);
  }
  await page.evaluate(() => localStorage.setItem('gl', 'en'));
  await page.reload();
  await expect(heading).toHaveText('Good evening, Klaus!');
});

test('Startseite: Tipp des Tages ist zugeklappt und wechselt täglich', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T14:00:00'));
  await openApp(page, { local: { gh2: PLANTS } });
  const text = page.locator('.gh-tip p');
  await expect(text).toBeHidden();
  await page.getByText('Tipp des Tages').click();
  await expect(text).toBeVisible();
  const today = await text.textContent();
  expect(today.length).toBeGreaterThan(20);
  await page.clock.setFixedTime(new Date('2026-12-23T14:00:00'));
  await page.reload();
  await expect(text).toBeHidden();
  await expect(text).not.toHaveText(today);
});

test('Startseite: „Foto machen“ ist beim Öffnen ohne Wischen zu sehen, auch auf kleinen Handys', async ({ page }) => {
  for (const [width, height, zoom] of [[320, 568, '1'], [360, 640, '1'], [360, 640, '1.4']]) {
    await page.setViewportSize({ width, height });
    await openApp(page, { local: { gh2: PLANTS, gz: zoom, gset: '{"name":"Klaus"}' } });
    const photo = await page.locator('.tile', { hasText: 'Foto machen' }).boundingBox();
    const nav = await page.locator('#nav').boundingBox();
    expect(photo.y + photo.height, `${width}x${height}, Schrift ${zoom}`).toBeLessThan(nav.y - 20);
  }
});

// Lange Wörter und Texte wie aus echten Pflegeplänen
const LONG = JSON.stringify([
  { name: 'Schmetterlingsflieder', diag: '', bed: 'Gewächshaus', todos: [{ t: 'Altes Laub und heruntergefallene Blätter rund um die Rose einsammeln und im Hausmüll entsorgen', done: false }] },
  { name: 'Tomate', diag: '', todos: [{ t: 'Alte Stützstäbe und Körbe auf Schäden kontrollieren.', done: false }] }
]);
for (const [width, zoom] of [[320, 1], [360, 1], [360, 1.4], [412, 1.2]]) {
  test(`Layout: nichts ragt über den Bildschirm hinaus (${width} px, Schrift ${zoom})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openApp(page, { local: { gh2: LONG, gz: String(zoom), gb: '["Gewächshaus"]' } });
    for (const open of ['show("home")', 'GH_GO.garten()', 'GH_GO.karte()', 'GH_GO.woche()', 'GH_GO.chat()', 'GH_GO.galerie()', 'GH_GO.einkauf()', 'show("set-s")']) {
      await page.evaluate(open);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), open).toBeLessThanOrEqual(0);
    }
  });
}

test('Konto erstellen geht erst mit bestätigtem Alter und Nutzungsbedingungen', async ({ page }) => {
  await openApp(page);
  await page.evaluate(() => {
    window.GH_ACCOUNT_CARD.querySelector('button').click(); // „Anmelden oder Konto erstellen“
  });
  await expect(page.locator('#ghAgree')).toHaveCount(0); // beim Anmelden braucht es kein Häkchen
  await page.locator('#ghAuth button', { hasText: 'Konto erstellen' }).click();
  await page.locator('#ghAuth input[type=email]').fill('eva@example.com');
  await page.locator('#ghAuth input[type=password]').fill('langes-passwort');
  await page.locator('#ghAuth button', { hasText: /^Konto erstellen$/ }).click();
  await expect(page.locator('#ghAuth [role=alert]')).toHaveText('Bitte setzen Sie zuerst das Häkchen.');
  await page.locator('#ghAgree').check();
  await page.locator('#ghAuth button', { hasText: /^Konto erstellen$/ }).click();
  await expect(page.getByText('Bitte setzen Sie zuerst das Häkchen.')).toHaveCount(0);
});

test('Fenster lassen sich mit der Tastatur bedienen: Tab bleibt drin, Escape schließt', async ({ page }) => {
  await openApp(page, { local: { gh2: PLANTS } });
  await page.evaluate(() => window.GH_GO.garten());
  const opener = page.locator('#garten-s button', { hasText: 'Pflanze hinzufügen' }).first();
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.gpl-sheet')).toBeVisible();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('.gpl-sheet'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.gpl-sheet')).toHaveCount(0);
  await expect(opener).toBeFocused();
});
