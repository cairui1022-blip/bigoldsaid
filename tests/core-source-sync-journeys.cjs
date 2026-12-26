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
  const day = '2026-12-20', lateDay = '2026-12-19', newest = '2026-12-18', crossDay = '2026-12-17';
  const makeRun = (sourceId, status) => ({ id: sourceId, sourceId, day, status, failure: null, startedAt: '2026-12-20T00:15:00Z', endedAt: null,
    lastAttemptAt: '2026-12-21T01:15:00Z', nextAt: null, attempt: 2, discovered: status === 'partial' ? 26 : 0, duplicates: 0, published: 0, missing: 0, manualDay: null, candidates: [], attempts: [] });
  const todayBeacon = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short' }).format(new Date());
  let rechecks = 0;
  let published = false;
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
    if (url.pathname === '/api/admin/core-source-sync/runs/x-partial/candidates') {
      assert.equal(url.searchParams.get('page'), '2');
      return route.fulfill({ json: { page: 2, total: 26, items: [{ id: 'older-candidate', title: '翻页才可见的候选', sourceUrl: 'https://x.com/fixture/status/50',
        evidenceUrl: null, uploadDay: day, sourceDay: null, ingestedDay: published ? todayBeacon : null,
        state: published ? 'published' : 'missing_evidence', reason: published ? null : 'source_unreadable', nextAt: null,
        manualDay: rechecks ? todayBeacon : null, viewpointIds: published ? ['released-viewpoint'] : [] }] } });
    }
    if (url.pathname === '/api/admin/core-source-sync/candidates/older-candidate/recheck' && route.request().method() === 'POST') {
      rechecks++;
      return route.fulfill({ json: { status: 'queued' } });
    }
    if (url.pathname === '/api/admin/core-source-sync/logs') {
      const date = url.searchParams.get('date'), page = Number(url.searchParams.get('page'));
      if (date === crossDay) return route.fulfill({ json: { page, total: 21,
        items: [page === 1 ? makeRun('x-zero', 'no_updates') : makeRun('x-fail', 'failed')],
        overview: { count: 21, anomalies: 1, discovered: 2, output: 1, firstAnomalyPage: 2 },
      } });
      if (date === lateDay) { await late.promise; return route.fulfill({ json: { page: 1, items: [makeRun('x-fail', 'failed')], total: 1 } }).catch(() => {}); }
      const items = date === day ? [makeRun('x-partial','partial'),makeRun('x-zero','no_updates'),makeRun('x-fail','failed')]
        : date === todayBeacon ? [{ ...makeRun('x-partial', 'partial'), day: todayBeacon, published: Number(published) }] : [];
      return route.fulfill({ json: { page: 1, items, total: items.length } });
    }
    return route.fulfill({ status: 404, json: { error: 'No fixture for this route' } });
  });
  try {
    await page.clock.install();
    await page.goto(`${origin}/admin?tab=autocrawl`, { waitUntil: 'domcontentloaded' });
    await page.locator('input[type=password]').first().fill('fixture-passcode');
    await page.locator('form button[type=submit]').click();
    await page.getByRole('button', { name: '定向采集', exact: true }).click();
    const date = page.getByLabel('定向采集日期（北京时间）');
    await date.fill(day);
    for (const state of ['采集失败', '部分完成', '无更新', '未执行']) await page.getByText(state, { exact: true }).waitFor();
    await page.getByText('计划日 2026-12-20', { exact: false }).first().waitFor();
    assert.match(await page.locator('section').filter({ has: page.getByText('最后尝试', { exact: false }) }).first().innerText(), /2026-12-21/);
    const run = page.locator('li').filter({ has: page.getByRole('heading', { name: /Elon Musk/ }) }).first();
    const overview = page.getByRole('group', { name: '当页运行概览' });
    await overview.getByText('异常 2 次', { exact: true }).waitFor();
    await overview.getByRole('button', { name: '查看首个异常' }).click();
    await run.getByRole('button', { name: '下一页候选' }).click();
    await run.getByRole('link', { name: '翻页才可见的候选' }).waitFor();
    await run.getByRole('button', { name: '重新核验', exact: true }).click();
    const queued = run.getByRole('button', { name: '今日已安排核验' });
    await queued.waitFor();
    assert.equal(await queued.isDisabled(), true);
    assert.equal(rechecks, 1);
    const oldRequest = page.waitForRequest(req => req.url().includes(lateDay));
    await date.fill(lateDay);
    await oldRequest;
    await date.fill(newest);
    await page.getByText('该计划日没有定向采集记录。').waitFor();
    late.resolve();
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.equal(await page.getByText('采集失败', { exact: true }).count(), 0);
    await page.getByRole('button', { name: '回到今天' }).click();
    await run.getByText('查看运行和候选明细').click();
    await run.getByRole('button', { name: '下一页候选' }).click();
    await run.getByText('缺少原文证据', { exact: false }).waitFor();
    published = true;
    await page.clock.runFor(15_000);
    await run.getByRole('button', { name: '查看观点', exact: true }).waitFor({ timeout: 2500 });
    assert.equal(await run.getByText('第 2 页 · 共 26 条', { exact: true }).count(), 1);
    await date.fill(crossDay);
    const daily = page.getByRole('group', { name: '当日运行概览' });
    await daily.getByText('任务 21 条', { exact: true }).waitFor();
    await daily.getByText('异常 1 次', { exact: true }).waitFor();
    await daily.getByRole('button', { name: '查看首个异常' }).click();
    await page.locator('details#core-run-x-fail[open]').waitFor({ state: 'visible' });
    assert.deepEqual(errors, []);
  } finally { late.resolve(); await page.close(); }
});
