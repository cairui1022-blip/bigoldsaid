// Run against the built admin UI; every network request is intercepted.
const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { statSync } = require('node:fs');
const { resolve, sep } = require('node:path');
const { chromium } = require('playwright-core');
const origin = 'http://localhost:9174';
const dist = resolve(process.env.CORE_SYNC_BROWSER_DIST || resolve(__dirname, '../dist'));
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN }); });
after(async () => { await browser?.close(); });

test('admin distinguishes no run, zero, partial and failed; old date responses cannot replace the selected date', { timeout: 15000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 } });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const user = { uid: 'fixture-admin', email: null, phone: null, name: '管理员', role: 'admin' };
  const source = (id, name) => ({ id, name, platform: 'x', platformId: '42', leaderId: null, handle: '@fixture', state: 'enabled', verified: true });
  const sources = [source('x-partial','Elon Musk'),source('x-zero','Sam Altman'),source('x-fail','Elad Gil'),source('x-not-started','Demis Hassabis')];
  const day = '2026-12-20', lateDay = '2026-12-19', newest = '2026-12-18';
  const makeRun = (sourceId, status) => ({ id: sourceId, sourceId, day, status, failure: null, startedAt: '2026-12-20T00:15:00Z', endedAt: null,
    lastAttemptAt: '2026-12-21T01:15:00Z', nextAt: null, attempt: 2, discovered: 0, duplicates: 0, published: 0, missing: 0, manualDay: null, candidates: [], attempts: [] });
  const late = Promise.withResolvers();
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith('/api/')) {
      const file = resolve(dist, '.' + url.pathname);
      if (file.startsWith(dist + sep) && statSync(file, { throwIfNoEntry: false })?.isFile()) return route.fulfill({ path: file });
      return route.fulfill({ path: resolve(dist, 'index.html'), contentType: 'text/html' });
    }
    if (url.pathname === '/api/admin/auth/status') return route.fulfill({ json: { mode: 'claimed' } });
    if (url.pathname === '/api/admin/auth/login') return route.fulfill({ json: { user, token: 'fixture' } });
    if (url.pathname === '/api/leaders') return route.fulfill({ json: { leaders: [] } });
    if (url.pathname === '/api/admin/core-source-sync/sources') return route.fulfill({ json: { sources, collect: ['x'], publish: ['x'] } });
    if (url.pathname === '/api/admin/core-source-sync/logs') {
      const date = url.searchParams.get('date');
      if (date === lateDay) { await late.promise; return route.fulfill({ json: { page: 1, items: [makeRun('x-fail', 'failed')], total: 1 } }).catch(() => {}); }
      const items = date === day ? [makeRun('x-partial','partial'),makeRun('x-zero','no_updates'),makeRun('x-fail','failed')] : [];
      return route.fulfill({ json: { page: 1, items, total: items.length } });
    }
    return route.fulfill({ status: 404, json: { error: 'No fixture for this route' } });
  });
  try {
    await page.goto(`${origin}/admin?tab=autocrawl`, { waitUntil: 'domcontentloaded' });
    await page.locator('input[type=password]').first().fill('fixture-passcode');
    await page.locator('form button[type=submit]').click();
    await page.getByRole('button', { name: '定向采集', exact: true }).click();
    const date = page.getByLabel('定向采集日期（北京时间）');
    await date.fill(day);
    for (const state of ['采集失败', '部分完成', '无更新', '未执行']) await page.getByText(state, { exact: true }).waitFor();
    await page.getByText('计划日 2026-12-20', { exact: false }).first().waitFor();
    assert.match(await page.locator('section').filter({ has: page.getByText('最后尝试', { exact: false }) }).first().innerText(), /2026-12-21/);
    const oldRequest = page.waitForRequest(req => req.url().includes(lateDay));
    await date.fill(lateDay);
    await oldRequest;
    await date.fill(newest);
    await page.getByText('该计划日没有定向采集记录。').waitFor();
    late.resolve();
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(await page.getByText('采集失败', { exact: true }).count(), 0);
    assert.deepEqual(errors, []);
  } finally { late.resolve(); await page.close(); }
});
