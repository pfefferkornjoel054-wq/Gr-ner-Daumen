// Server-Funktion /api/claude: Tageslimit und Notbetrieb, ohne echte KI-Aufrufe
const { test, expect } = require('playwright/test');
const handler = require('../api/claude.js');

function fakeRes() {
  const r = { s: 0, j: null, setHeader() {}, status(c) { r.s = c; return r; }, json(j) { r.j = j; return r; } };
  return r;
}
async function call(quota, auth) {
  process.env.ANTHROPIC_API_KEY = 'test';
  const orig = global.fetch;
  global.fetch = async (url) => {
    if (String(url).includes('/rpc/use_ai_quota')) return quota === 'down' ? { ok: false, status: 404 } : { ok: true, status: 200, json: async () => quota };
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'Antwort' }], stop_reason: 'end_turn' }) };
  };
  const r = fakeRes();
  try { await handler({ method: 'POST', headers: { 'x-real-ip': '10.0.0.' + Math.floor(Math.random() * 250), authorization: auth || '' }, body: { prompt: 'Hallo' } }, r); }
  finally { global.fetch = orig; }
  return r;
}

test('Konto innerhalb des Limits bekommt eine Antwort', async () => {
  const r = await call(true, 'Bearer tok_1234567890abcdefghijkl');
  expect(r.s).toBe(200);
  expect(r.j.text).toBe('Antwort');
});
test('Konto über dem Tageslimit bekommt 429 "daily"', async () => {
  const r = await call(false, 'Bearer tok_1234567890abcdefghijkl');
  expect(r.s).toBe(429); expect(r.j.code).toBe('daily');
});
test('Gast über dem Tageslimit bekommt 429 "guest"', async () => {
  const r = await call(false, '');
  expect(r.s).toBe(429); expect(r.j.code).toBe('guest');
});
test('Zähler nicht erreichbar: App funktioniert weiter', async () => {
  const r = await call('down', '');
  expect(r.s).toBe(200);
});
test('Lange Anweisung mit vollem Garten kommt ungekürzt bei der KI an', async () => {
  process.env.ANTHROPIC_API_KEY = 'test';
  const orig = global.fetch, system = 'x'.repeat(8000) + 'ENDE';
  let sent;
  global.fetch = async (url, o) => {
    if (String(url).includes('/rpc/use_ai_quota')) return { ok: true, status: 200, json: async () => true };
    sent = JSON.parse(o.body);
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn' }) };
  };
  try { await handler({ method: 'POST', headers: { 'x-real-ip': '10.1.0.1' }, body: { prompt: 'Hallo', system } }, fakeRes()); }
  finally { global.fetch = orig; }
  expect(sent.system).toBe(system);
});
test('Pflegeplan: die KI hat genug Platz für alle acht Aufgaben', async () => {
  process.env.ANTHROPIC_API_KEY = 'test';
  const orig = global.fetch;
  let sent;
  global.fetch = async (url, o) => {
    if (String(url).includes('/rpc/use_ai_quota')) return { ok: true, status: 200, json: async () => true };
    sent = JSON.parse(o.body);
    return { ok: true, json: async () => ({ content: [{ type: 'text', text: '{}' }], stop_reason: 'end_turn' }) };
  };
  try { await handler({ method: 'POST', headers: { 'x-real-ip': '10.1.0.2' }, body: { prompt: 'Plan', json: true } }, fakeRes()); }
  finally { global.fetch = orig; }
  expect(sent.max_tokens).toBe(2500); // bei 900 war die Antwort oft abgeschnitten und damit unbrauchbar
});
test('Nur POST erlaubt', async () => {
  const r = fakeRes(); await handler({ method: 'GET', headers: {} }, r);
  expect(r.s).toBe(405);
});

test('Fehlerprotokoll nimmt Meldungen an und lehnt GET ab', async () => {
  const log = require('../api/log.js');
  const out = []; const orig = console.error; console.error = (...a) => out.push(a.join(' '));
  try {
    const r = { s: 0, setHeader() {}, status(c) { r.s = c; return r; }, end() { return r; } };
    await log({ method: 'POST', headers: { 'x-real-ip': '1.1.1.1' }, body: { msg: 'Testfehler', src: '/gh-home.js', line: 3 } }, r);
    expect(r.s).toBe(204);
    expect(out.join('')).toContain('Testfehler');
    await log({ method: 'GET', headers: {} }, r);
    expect(r.s).toBe(405);
  } finally { console.error = orig; }
});
