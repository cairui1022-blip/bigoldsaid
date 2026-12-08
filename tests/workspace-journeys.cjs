// Run after building dist: BROWSER_BIN=/path/to/chromium node --test tests/workspace-journeys.cjs
// Requires playwright-core resolvable by Node (e.g. via NODE_PATH) and a local Chromium.
// All HTTP requests are intercepted; this suite never uses real accounts or services.
const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { resolve, join, sep } = require('node:path');
const { existsSync, statSync } = require('node:fs');
const { chromium } = require('playwright-core');

const origin = 'http://localhost:9173';
const dist = resolve(__dirname, '../dist');
const dates = ['2026-12-07', '2026-12-06', '2026-12-05'];
const now = `${dates[0]}T09:00:00+08:00`;
const domain = 'AI与世界模型';
const leader = { id: 'leader-fixture', name: 'Fixture Leader', company: 'Fixture Lab', title: 'Researcher', category: '科技', avatarInitials: 'FL', avatarTone: 'blue', youtubeKeywords: [], coreValues: [], skillConfig: {} };
const vp = { id: 'vp-fixture', leaderId: leader.id, summary: '电力容量预测', evidenceQuote: 'A quoted excerpt.', viewpointType: 'prediction', domainTag: domain, timeHorizon: 'none', publishedAt: now, createdAt: now, sourcePublishedDate: dates[0], sourceDateVerified: true, verificationStatus: 'pending', leader,
  source: { id: 'raw-fixture', platform: 'interview', sourceUrl: 'https://example.com/fixture', title: 'Fixture source', rawText: '' } };
const notebook = { id: '00000000-0000-4000-8000-000000000001', title: '云端研报本样本', thesisSummary: null, domainTag: domain, createdAt: now, updatedAt: now, items: [] };
const bookKey = 'listen_leaders_guest_notebooks_v1';
const earlierId = '/api/viewpoints/earlier-fixture';
const vpUrl = `/api/viewpoints/${vp.id}`;
const snapshot = { date: dates[0], headline: '原范围的 AI 晨报', bullets: ['原范围样本'], watchItem: '', generatedAt: now, sourceCount: 1 };
const brief = (date = dates[0], domains = '', crawl = {}) => ({ date, generatedAt: now, timeZone: 'Asia/Shanghai', scopeSummary: `简报范围 ${date} ${domains}`.trim(), availableDates: dates, aiAvailable: true, aiSnapshot: null, unreadCount: 0, recent24hCount: 0, recent72hCount: 0, newItems: [], recentHighlights: [], forecastCalendar: { upcoming30d: [], upcoming30dTotal: 0, overdueUnverified: [], overdueUnverifiedTotal: 0, recentlyVerified: [] }, conflictRadar: [], stanceShifts: [{ leaderId: leader.id, leaderName: leader.name, domainTag: domain, earlierYear: 2025, laterYear: 2026, earlierViewpointId: 'earlier-fixture', earlierSummary: 'Earlier stance', laterSummary: 'Later stance', viewpointId: vp.id, shiftAnalysis: '' }], domainHeat: [], bridgeAlerts: [], crawlSummary: { enabled: true, scheduleHourUtc8: 8, lastRunAt: now, lastRunPublished: 2, lastRunStatus: 'completed', lastRunFailedLeaders: 0, lastPublishedAt: now, ...crawl } });
const full = { ...vp, source: { ...vp.source, rawText: `Before. ${vp.evidenceQuote} After.` } };
const show = (page, s) => page.getByText(s, { exact: true }).waitFor();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const response = (page, path, method = 'GET') => page.waitForResponse(r => new URL(r.url()).pathname === path && r.request().method() === method);
const hold = () => Promise.withResolvers();
const painted = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const ok = (route, json) => route.fulfill({ json });
const fail = (route, error) => route.fulfill({ status: 500, json: { error } });

let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN, headless: true }); });
after(async () => { await browser?.close(); });

function journey(name, steps, handlers = {}, viewport = { width: 1280, height: 620 }) {
  test(name, { timeout: 12000 }, async () => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport });
    const page = await context.newPage();
    page.setDefaultTimeout(3500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (url.origin !== origin) return route.abort();
      const path = url.pathname;
      if (handlers[path]) return handlers[path](route, url, req);
      if (!path.startsWith('/api/')) {
        const file = resolve(dist, `.${path}`);
        if (file.startsWith(`${dist}${sep}`) && existsSync(file) && statSync(file).isFile()) return route.fulfill({ path: file });
        return route.fulfill({ path: join(dist, 'index.html'), contentType: 'text/html' });
      }
      if (path === '/api/leaders') return ok(route, { leaders: [leader] });
      if (path === '/api/auth/phone/login') return ok(route, { token: 'fixture-token', user: { uid: 'fixture-user', name: '测试账号', phone: '+14155550199', email: null, role: 'user', authProvider: 'phone' } });
      if (path === '/api/notebooks') return ok(route, { notebooks: [notebook] });
      if (path === '/api/watchlist') return ok(route, { leaderIds: [], domains: [] });
      if (path === '/api/daily-briefing') return ok(route, brief(url.searchParams.get('date') || undefined, url.searchParams.get('domains') || ''));
      if (path === '/api/viewpoints') return ok(route, { viewpoints: [vp], total: 21 });
      if (path === vpUrl) return ok(route, { viewpoint: full });
      return route.fulfill({ status: 404, json: { error: 'No fixture for this route' } });
    });
    try {
      await steps(page);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
}

async function home(page) {
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await show(page, `简报范围 ${dates[0]}`);
}

async function signIn(page, waitForWorkspace = true) {
  await button(page, '登录 / 手机号注册').click();
  await page.getByLabel('手机号码').fill('4155550199');
  await page.getByLabel('登录密码').fill('fixture-password');
  const loaded = waitForWorkspace ? response(page, '/api/watchlist') : null;
  await page.locator('form').getByRole('button', { name: '手机号登录', exact: true }).click();
  await show(page, '测试账号');
  if (loaded) await (await loaded).finished();
  await painted(page);
}

const dateGate = hold();
journey('a late briefing GET cannot replace the latest date', async page => {
  await home(page);
  const picker = page.getByLabel('选择早报日期');
  const requested = page.waitForRequest(r => new URL(r.url()).searchParams.get('date') === dates[1]);
  await picker.selectOption(dates[1]);
  await requested;
  assert.equal(await page.getByText(`简报范围 ${dates[0]}`, { exact: true }).isVisible(), false);
  await picker.selectOption(dates[2]);
  await show(page, `简报范围 ${dates[2]}`);
  const late = page.waitForResponse(r => new URL(r.url()).searchParams.get('date') === dates[1]);
  dateGate.resolve();
  await (await late).finished();
  await painted(page);
  assert.equal(await picker.inputValue(), dates[2]);
  assert.equal(await page.getByText(`简报范围 ${dates[2]}`, { exact: true }).isVisible(), true);
}, { '/api/daily-briefing': async (route, url) => {
  const date = url.searchParams.get('date') || dates[0];
  if (date === dates[1]) await dateGate.promise;
  return ok(route, brief(date));
} });

const aiGate = hold();
journey('AI briefing belongs to the date and watchlist that requested it', async page => {
  await home(page);
  const requested = page.waitForRequest(r => new URL(r.url()).pathname === '/api/daily-briefing/generate');
  await button(page, '生成今日 AI 晨报').click();
  assert.equal((await requested).postDataJSON().date, dates[0]);
  await page.getByLabel('选择早报日期').selectOption(dates[2]);
  await show(page, `简报范围 ${dates[2]}`);
  await button(page, '订阅配置').click();
  await button(page, '能源').click();
  await show(page, `简报范围 ${dates[2]} 能源`);
  assert.equal(await page.getByLabel('选择早报日期').inputValue(), dates[2]);
  const sent = response(page, '/api/daily-briefing/generate', 'POST');
  aiGate.resolve();
  await (await sent).finished();
  await painted(page);
  assert.equal(await page.getByText(snapshot.headline, { exact: true }).isVisible(), false);
  await page.getByLabel('选择早报日期').selectOption(dates[0]);
  await show(page, `简报范围 ${dates[0]} 能源`);
  assert.equal(await page.getByText(snapshot.headline, { exact: true }).isVisible(), false);
  await button(page, '能源').click();
  await show(page, snapshot.headline);
}, { '/api/daily-briefing/generate': async route => { await aiGate.promise; return ok(route, { snapshot }); },
  '/api/daily-briefing': (route, url) => {
    const domains = url.searchParams.get('domains') || '';
    const result = brief(url.searchParams.get('date') || undefined, domains);
    return ok(route, { ...result, availableDates: domains ? dates.slice(0, 2) : dates });
  } });

let imported = false;
journey('guest import stays in the phone session, and refreshing can be retried without re-import', async page => {
  await page.addInitScript(({ bookKey, notebook }) => {
    if (!localStorage.getItem('fixture-initialized')) {
      localStorage.setItem(bookKey, JSON.stringify([{ ...notebook, id: 'guest-book', title: '游客研报样本' }]));
      localStorage.setItem('fixture-initialized', '1');
    }
  }, { bookKey, notebook });
  await home(page);
  await signIn(page);
  await button(page, '个人研报本').click();
  const sent = page.waitForRequest(r => new URL(r.url()).pathname === '/api/workspace/import');
  await page.getByRole('button', { name: /确认导入当前账号/ }).click();
  assert.equal((await sent).headers().authorization, 'Bearer fixture-token');
  await show(page, '测试账号');
  await button(page, '重试刷新工作区').click();
  await page.getByRole('button', { name: /游客研报样本/ }).waitFor();
  assert.equal(await page.evaluate(key => localStorage.getItem(key), bookKey), null);
}, { '/api/workspace/import': route => {
  assert.equal(imported, false);
  imported = true;
  return ok(route, { saved: true });
}, '/api/notebooks': (() => {
  let failed = false;
  return route => {
    if (imported && !failed) { failed = true; return fail(route, '模拟刷新失败'); }
    return ok(route, { notebooks: imported ? [notebook, { ...notebook, id: 'imported-book', title: '游客研报样本' }] : [notebook] });
  };
})() });

const saveGate = hold();
let puts = 0;
let earlierSaveReturned = false;
let secondSentTooEarly = false;
journey('watchlist writes serialize and only the last failure rolls back to confirmed state', async page => {
  await home(page);
  await signIn(page);
  await button(page, '订阅配置').click();
  const first = page.waitForRequest(r => new URL(r.url()).pathname === '/api/watchlist' && r.method() === 'PUT');
  await button(page, '能源').click();
  assert.deepEqual((await first).postDataJSON().domains, ['能源']);
  const second = page.waitForRequest(r => new URL(r.url()).pathname === '/api/watchlist' && r.method() === 'PUT');
  await button(page, '具身智能').click();
  await page.getByRole('button', { name: /订阅配置\s*\(2\)/ }).waitFor();
  await painted(page);
  saveGate.resolve();
  assert.deepEqual((await second).postDataJSON().domains, ['能源', '具身智能']);
  await show(page, `简报范围 ${dates[0]} 能源,具身智能`);
  assert.equal(secondSentTooEarly, false);
  await button(page, '能源').click();
  await page.getByRole('alert').getByText(/关注保存失败/).waitFor();
  await page.getByRole('button', { name: /订阅配置\s*\(2\)/ }).waitFor();
}, { '/api/watchlist': async (route, url, req) => {
  if (req.method() === 'GET') return ok(route, { leaderIds: [], domains: [] });
  if (++puts === 1) { await saveGate.promise; earlierSaveReturned = true; return fail(route, '模拟较早保存失败'); }
  if (puts === 2) { secondSentTooEarly = !earlierSaveReturned; return ok(route, req.postDataJSON()); }
  return fail(route, '关注保存失败');
} });

journey('briefing evidence error is visible and retry opens the drawer', async page => {
  await home(page);
  await page.getByRole('tab', { name: /分歧与转向/ }).click();
  const trigger = button(page, '[2025] Earlier stance');
  await trigger.press('Enter');
  const alert = page.getByRole('alert').filter({ hasText: '无法打开原声溯源' });
  await alert.getByRole('button', { name: '重试' }).press('Enter');
  await page.getByRole('dialog', { name: '原声溯源抽屉' }).getByRole('link', { name: '查看原文' }).waitFor();
  await page.keyboard.press('Escape');
  await painted(page);
  assert.equal(await trigger.evaluate(el => document.activeElement === el), true);
}, { [earlierId]: (() => { let n = 0; return route => ++n === 1 ? fail(route, '模拟溯源失败') : ok(route, { viewpoint: full }); })() });

journey('source context failure keeps the excerpt and source link, and is retryable', async page => {
  await home(page);
  const trigger = button(page, '原声溯源');
  await trigger.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog', { name: '原声溯源抽屉' });
  await drawer.getByRole('link', { name: '查看原文' }).waitFor();
  const error = drawer.getByRole('alert').filter({ hasText: '原始上下文加载失败' });
  await error.waitFor();
  assert.ok(await drawer.getByText(vp.evidenceQuote, { exact: true }).count() > 0);
  await error.getByRole('button', { name: '重试' }).click();
  await drawer.getByText('Before.', { exact: false }).waitFor();
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(el => document.activeElement === el), true);
}, { [vpUrl]: (() => { let n = 0; return route => ++n === 1 ? fail(route, '模拟全文失败') : ok(route, { viewpoint: full }); })() }, { width: 390, height: 720 });

journey('search respects the chosen time range; history restores feed page and scroll', async page => {
  await home(page);
  const thirty = button(page, '近 30 天');
  await thirty.click();
  const filtered = page.waitForRequest(r => new URL(r.url()).searchParams.get('q') === '电力');
  await page.getByRole('searchbox', { name: '搜索观点' }).fill('电力');
  assert.equal(new URL((await filtered).url()).searchParams.get('days'), '30');
  const pageTwo = page.waitForResponse(r => { const u = new URL(r.url()); return u.pathname === '/api/viewpoints' && u.searchParams.get('page') === '2'; });
  await button(page, '下一页').click();
  await (await pageTwo).finished();
  await show(page, '2 / 2');
  await painted(page);
  const scroll = await page.evaluate(() => { window.scrollTo(0, document.body.scrollHeight); return scrollY; });
  await button(page, '大佬思想库').click();
  await page.getByRole('heading', { name: '大佬思想库' }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('tab'), 'leaders');
  await page.goBack();
  await show(page, '2 / 2');
  await painted(page);
  assert.equal(await thirty.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.getByRole('searchbox', { name: '搜索观点' }).inputValue(), '电力');
  assert.ok(scroll > 0);
  assert.equal(await page.evaluate(() => scrollY), scroll);
  await page.goForward();
  await page.getByRole('heading', { name: '大佬思想库' }).waitFor();
}, {}, { width: 1280, height: 460 });

journey('Enter and Space on Follow do not activate the surrounding leader card', async page => {
  await home(page);
  await button(page, '大佬思想库').click();
  await button(page, '关注').focus();
  await page.keyboard.press('Enter');
  await button(page, '已关注').waitFor();
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('listen_leaders_guest_watchlist_v1')).leaderIds), [leader.id]);
  await page.keyboard.press('Space');
  await button(page, '关注').waitFor();
  await page.getByRole('heading', { name: '大佬思想库' }).waitFor();
});

const otherVp = { ...full, id: 'other', summary: '软件订阅收入' };
const morePower = { ...full, id: 'more-power', summary: '未来电力需求' };
const target = { anchor: dates[0], anchorLabel: '发言日', startsOn: '2026-12-27', endsOn: '2026-12-27', label: '2026-12-27', basis: 'fixture' };
const timeline = { asOf: dates[0], lookbackStart: '2024-12-07', coveredLeaders: 1, reviewedViewpoints: 3, expired: [], undated: [], beyond: [], unverified: [], windows: [{ key: '1m', label: '1 个月内', from: dates[0], through: '2027-01-07', entries: [full, morePower, otherVp].map(viewpoint => ({ viewpoint, claimType: 'prediction', target })) }] };
const synthGate = hold();
let synthCount = 0;
journey('timeline sends the keyword, keeps citations clickable, and ignores results after filter changes', async page => {
  await home(page);
  await button(page, '预测时间线').click();
  const search = page.getByPlaceholder('搜索预测主题、关键词、公司或人物…');
  await search.fill('电力');
  await page.getByRole('region', { name: '未来十年时间刻度带' }).getByRole('button', { name: /1 个月内/ }).click();
  const requested = page.waitForRequest(r => new URL(r.url()).pathname === '/api/horizon-synthesis');
  await button(page, '提炼该窗口共识与分歧').click();
  const payload = (await requested).postDataJSON();
  assert.equal(payload.query, '电力');
  assert.deepEqual(payload.viewpointIds, [vp.id, morePower.id]);
  await button(page, `@${leader.name}`).click();
  const drawer = page.getByRole('dialog', { name: '原声溯源抽屉' });
  await drawer.getByRole('link', { name: '查看原文' }).waitFor();
  await page.keyboard.press('Escape');
  const late = response(page, '/api/horizon-synthesis', 'POST');
  const pending = page.waitForRequest(r => new URL(r.url()).pathname === '/api/horizon-synthesis');
  await button(page, '提炼该窗口共识与分歧').click();
  await pending;
  await search.fill('软件');
  await button(page, otherVp.summary).waitFor();
  synthGate.resolve();
  await (await late).finished();
  await painted(page);
  assert.equal(await page.getByText('过期研判', { exact: false }).isVisible(), false);
}, { '/api/horizon-matrix': route => ok(route, { timeline }), '/api/horizon-synthesis': async route => {
  const n = ++synthCount;
  if (n === 2) await synthGate.promise;
  return ok(route, { consensus: [{ text: n === 2 ? '过期研判' : '电力研判', citations: [{ viewpointId: vp.id, leaderName: leader.name }] }], divergence: [], updatedAt: now });
} });

const changeScopeGate = hold();
journey('leaving a briefing scope suppresses a late evidence drawer', async page => {
  await home(page);
  await page.getByRole('tab', { name: /分歧与转向/ }).click();
  const requested = page.waitForRequest(r => new URL(r.url()).pathname === earlierId);
  await button(page, '[2025] Earlier stance').click();
  await requested;
  await page.getByLabel('选择早报日期').selectOption(dates[2]);
  await show(page, `简报范围 ${dates[2]}`);
  const late = response(page, earlierId);
  changeScopeGate.resolve();
  await (await late).finished();
  await painted(page);
  assert.equal(await page.getByRole('dialog').count(), 0);
}, { [earlierId]: async route => { await changeScopeGate.promise; return ok(route, { viewpoint: full }); } });

journey('the drawer does not mix a new source body with the previous source link', async page => {
  await home(page);
  await button(page, '原声溯源').click();
  const drawer = page.getByRole('dialog', { name: '原声溯源抽屉' });
  await drawer.getByRole('status').filter({ hasText: '信源已变更' }).waitFor();
  assert.equal(await drawer.getByRole('link', { name: '查看原文' }).getAttribute('href'), vp.source.sourceUrl);
  assert.equal(await drawer.getByText('A different source body.').count(), 0);
}, { [vpUrl]: route => ok(route, { viewpoint: { ...full, source: { ...full.source, sourceUrl: 'https://example.com/updated', rawText: 'A different source body.' } } }) });

const watchReloadGate = hold();
let watchReads = 0;
let cloudDomains = [];
journey('same-account re-login waits for an already-sent save and blocks premature AI generation', async page => {
  await home(page);
  await signIn(page);
  await button(page, '订阅配置').click();
  const first = page.waitForRequest(r => new URL(r.url()).pathname === '/api/watchlist' && r.method() === 'PUT');
  await button(page, '能源').click();
  await first;
  await page.getByTitle('退出登录', { exact: true }).click();
  await signIn(page, false);
  await show(page, '正在同步关注范围…');
  assert.equal(await button(page, '生成今日 AI 晨报').isDisabled(), true);
  assert.equal(watchReads, 1);
  watchReloadGate.resolve();
  await show(page, `简报范围 ${dates[0]} 能源`);
  assert.equal(await button(page, '生成今日 AI 晨报').isEnabled(), true);
  assert.equal(watchReads, 2);
}, { '/api/watchlist': async (route, url, req) => {
  if (req.method() === 'GET') { watchReads++; return ok(route, { leaderIds: [], domains: cloudDomains }); }
  await watchReloadGate.promise;
  cloudDomains = req.postDataJSON().domains;
  return ok(route, { leaderIds: [], domains: cloudDomains });
} });

const importReadGate = hold();
let guestImportAttempts = 0;
let guestImportSaved = false;
let newBookBeforeRead = false;
const importedNotebook = { ...notebook, id: 'imported', title: '导入样本' };
const newNotebookTitle = '并发创建的研报';
journey('failed import preserves guest work and a concurrent create cannot be overwritten by refresh', async page => {
  await page.addInitScript(({ bookKey, notebook }) => {
    localStorage.setItem(bookKey, JSON.stringify([{ ...notebook, id: 'guest-import-test', title: '导入样本' }]));
  }, { bookKey, notebook });
  await home(page);
  await signIn(page);
  await button(page, '个人研报本').click();
  const importButton = page.getByRole('button', { name: /确认导入当前账号/ });
  await importButton.click();
  await page.getByRole('alert').filter({ hasText: '本机资料未删除' }).waitFor();
  assert.ok(await page.evaluate(key => localStorage.getItem(key), bookKey));
  const reading = page.waitForRequest(r => new URL(r.url()).pathname === '/api/notebooks' && r.method() === 'GET');
  await importButton.click();
  await reading;
  await button(page, '新建研报主题').click();
  await page.getByPlaceholder(/研报名称/).fill(newNotebookTitle);
  const writing = page.waitForRequest(r => new URL(r.url()).pathname === '/api/notebooks' && r.method() === 'POST');
  await button(page, '创建主题').click();
  await painted(page);
  importReadGate.resolve();
  await writing;
  await page.getByRole('button', { name: new RegExp(newNotebookTitle) }).waitFor();
  await page.getByRole('button', { name: /导入样本/ }).waitFor();
  assert.equal(newBookBeforeRead, false);
}, { '/api/workspace/import': route => {
  if (++guestImportAttempts === 1) return fail(route, '模拟导入失败');
  guestImportSaved = true;
  return ok(route, { saved: true });
}, '/api/notebooks': (() => {
  let refreshReleased = false;
  return async (route, url, request) => {
    if (request.method() === 'POST') {
      newBookBeforeRead = !refreshReleased;
      return ok(route, { notebook: { ...notebook, id: 'created-concurrently', title: newNotebookTitle } });
    }
    if (guestImportSaved) {
      await importReadGate.promise;
      refreshReleased = true;
      return ok(route, { notebooks: [notebook, importedNotebook] });
    }
    return ok(route, { notebooks: [notebook] });
  };
})() });

let feedTotal = 41;
journey('feed corrects page number when the total shrinks', async page => {
  await home(page);
  await show(page, '1 / 3');
  await button(page, '下一页').click();
  await show(page, '2 / 3');
  const responseOnThird = page.waitForResponse(r => new URL(r.url()).searchParams.get('page') === '3');
  await button(page, '下一页').click();
  await (await responseOnThird).finished();
  // Page 3 is now out of range. The app should return to a usable page, not strand the reader.
  await show(page, '2 / 2');
  await button(page, vp.summary).waitFor();
  assert.equal(await button(page, '上一页').isEnabled(), true);
  assert.equal(await button(page, '下一页').isDisabled(), true);
}, { '/api/viewpoints': (route, url) => {
  if (url.searchParams.get('page') === '3') {
    feedTotal = 21;
    return ok(route, { viewpoints: [], total: feedTotal });
  }
  return ok(route, { viewpoints: [vp], total: feedTotal });
} });

journey('home briefing surfaces a failed crawl instead of pretending data is fresh', async page => {
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await show(page, '每日 08:00 抓取即更新 · 最近一次采集失败，正在重试');
}, { '/api/daily-briefing': (route, url) => ok(route, brief(url.searchParams.get('date') || undefined, '', { lastRunStatus: 'failed', lastRunPublished: 0, lastPublishedAt: null })) });

journey('a paused crawler reports the failure without promising a retry', async page => {
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await show(page, '定时巡检已暂停 · 最近一次采集失败');
  assert.equal(await page.getByText('正在重试', { exact: false }).count(), 0);
}, { '/api/daily-briefing': (route, url) => ok(route, brief(url.searchParams.get('date') || undefined, '', { enabled: false, lastRunStatus: 'failed', lastRunPublished: 0, lastPublishedAt: null })) });

const adminRun = (over = {}) => ({ id: 'run-1', trigger: 'scheduled', mode: 'auto_publish', status: 'completed', leadersScanned: 6, leadersFailed: 0, lookbackDays: 3, itemsDiscovered: 4, itemsPublished: 3, itemsQueued: 1, itemsDeduplicated: 0, itemsRejected: 0, errorMessage: null, details: [], startedAt: now, finishedAt: now, ...over });
const adminCandidate = { id: 'cand-1', runId: 'run-partial', leaderId: leader.id, leaderName: leader.name, leaderNameCn: null, leaderCompany: leader.company, leaderAvatarUrl: null, leaderAvatarInitials: 'FL', leaderAvatarTone: 'blue', status: 'pending', platform: 'x', sourceTitle: 'Fixture post', sourceUrl: 'https://example.com/post', urlVerified: false, contentVerified: false, holdReason: 'source_unreadable', publishedAt: dates[0], summary: '待核验样本', evidenceQuote: 'A quoted excerpt.', evidenceTranslation: null, domainTag: domain, viewpointType: 'prediction', timeHorizon: 'none', targetYear: null, reasoningPremise: null, publishedViewpointId: null, createdAt: now };
const adminState = {
  config: { enabled: true, publishMode: 'auto_publish', scheduleHourUtc8: 8, leadersPerRun: 6, lookbackDays: 1, roundRobinOffset: 0, lastScheduledDate: dates[0], focusLeaderIds: [], defaultsVersion: 2 },
  isRunning: false, activeRunId: null, hasApiKey: true, nextScheduledRunLabel: '明天 08:00（UTC+8）',
  runs: [
    adminRun({ id: 'run-failed', status: 'failed', leadersScanned: 0, leadersFailed: 6, itemsDiscovered: 0, itemsPublished: 0, itemsQueued: 0, errorMessage: '全部 6 位人物检索失败，本轮没有取到任何数据，请查看下方人物明细。' }),
    adminRun({ id: 'run-partial', leadersScanned: 4, leadersFailed: 2, errorMessage: '2/6 位人物检索失败，本轮结果不完整，失败人物会在下一轮重新采集。' }),
  ],
  pendingCandidates: [adminCandidate],
};
journey('admin console defaults to crawl-and-publish and surfaces failed runs and held candidates', async page => {
  await page.goto(`${origin}/admin`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('管理员口令 / 密码').fill('fixture-admin-passcode');
  const unlocked = response(page, '/api/admin/auth/login', 'POST');
  await button(page, '验证并进入管理端').click();
  await unlocked;
  await show(page, '抓取即更新（原文核对通过）');
  await page.getByRole('heading', { name: /待核验队列（人工确认）/ }).waitFor();
  await show(page, '原文打不开（登录墙 / 反爬 / 死链）');
  await show(page, '采集失败');
  await show(page, '部分失败');
  await show(page, '失败 2');
  await page.getByText('回溯 3 天', { exact: false }).first().waitFor();
  await button(page, '人工确认全部上线 (1)').waitFor();
}, {
  '/api/admin/auth/status': route => ok(route, { mode: 'claimed', authenticatedAsAdmin: false }),
  '/api/admin/auth/login': route => ok(route, { token: 'admin-token', user: { uid: 'admin-fixture', name: '管理员', phone: null, email: null, role: 'admin', authProvider: 'admin_passcode' } }),
  '/api/admin/auto-crawl/status': route => ok(route, adminState),
});

const matrixScript = '**/assets/HorizonMatrixView-*.js';

journey('first visit loads the timeline chunk on demand and Back restores Pulse', async page => {
  const requestPaths = [];
  page.on('request', req => requestPaths.push(new URL(req.url()).pathname));
  const chunk = hold();
  await page.route(matrixScript, async route => { await chunk.promise; return route.fallback(); });
  try {
    await home(page);
    assert.equal(requestPaths.some(path => /\/(HorizonMatrixView|AdminPortalShell|AuthModal)-[^/]+\.js$/.test(path)), false);
    await button(page, '预测时间线').click();
    await show(page, '正在加载页面…');
    assert.equal(new URL(page.url()).searchParams.get('tab'), 'matrix');
    assert.ok(requestPaths.some(path => /\/HorizonMatrixView-[^/]+\.js$/.test(path)));
    assert.equal(await button(page, '近期异动流').isVisible(), true);
    chunk.resolve();
    await page.getByRole('region', { name: '预测时间线' }).waitFor();
    await page.goBack();
    await show(page, `简报范围 ${dates[0]}`);
    assert.equal(new URL(page.url()).searchParams.has('tab'), false);
  } finally {
    chunk.resolve();
  }
});

journey('a missing route chunk shows localized recovery and reload preserves the selected tab', async page => {
  await page.route(matrixScript, route => route.abort());
  await home(page);
  await button(page, '切换中英文').click();
  await button(page, 'Forecast Timeline').click();
  await page.getByRole('alert').filter({ hasText: 'This content could not be opened.' }).waitFor();
  assert.equal(await button(page, 'Pulse Feed').isVisible(), true);
  await page.unroute(matrixScript);
  await button(page, 'Reload page').click();
  await page.getByRole('region', { name: '预测时间线' }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('tab'), 'matrix');
});

journey('admin deep link loads its requested section without preloading the evidence drawer', async page => {
  const drawerRequests = [];
  page.on('request', req => {
    if (/\/assets\/EvidenceDrawer-[^/]+\.js$/.test(new URL(req.url()).pathname)) drawerRequests.push(req.url());
  });
  const chunk = hold();
  await page.route('**/assets/AdminPortalShell-*.js', async route => { await chunk.promise; return route.fallback(); });
  try {
    await page.goto(`${origin}/admin?tab=ai-settings`, { waitUntil: 'domcontentloaded' });
    await show(page, '正在加载页面…');
    chunk.resolve();
    await page.getByLabel('管理员口令 / 密码').fill('fixture-admin-passcode');
    await button(page, '验证并进入管理端').click();
    await page.getByRole('heading', { name: 'AI 设置', exact: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('tab'), 'ai-settings');
    assert.equal(await page.getByText('抓取即更新（原文核对通过）', { exact: true }).count(), 0);
    assert.deepEqual(drawerRequests, []);
    await button(page, '返回用户端').click();
    await show(page, `简报范围 ${dates[0]}`);
    await page.goBack();
    await page.getByRole('heading', { name: 'AI 设置', exact: true }).waitFor();
    await button(page, '观点纠偏管理').click();
    await button(page, vp.summary).click();
    await page.getByRole('dialog', { name: '原声溯源抽屉' }).getByRole('link', { name: '查看原文' }).waitFor();
    assert.ok(drawerRequests.length > 0);
  } finally {
    chunk.resolve();
  }
}, {
  '/api/admin/auth/status': route => ok(route, { mode: 'claimed', authenticatedAsAdmin: false }),
  '/api/admin/auth/login': route => ok(route, { token: 'admin-token', user: { uid: 'admin-fixture', name: '管理员', phone: null, email: null, role: 'admin', authProvider: 'admin_passcode' } }),
  '/api/admin/ai-settings': route => ok(route, { deepseekConfigured: true }),
  '/api/admin/viewpoints': route => ok(route, { viewpoints: [vp] }),
});

journey('a lazy sign-in dialog is dismissible before its code arrives', async page => {
  const chunk = hold();
  await page.route('**/assets/AuthModal-*.js', async route => { await chunk.promise; return route.fallback(); });
  try {
    await home(page);
    const trigger = button(page, '登录 / 手机号注册');
    await trigger.click();
    const pending = page.getByRole('dialog', { name: '正在加载窗口…' });
    await pending.waitFor();
    await page.keyboard.press('Escape');
    await pending.waitFor({ state: 'hidden' });
    chunk.resolve();
    await trigger.click();
    await page.getByRole('dialog', { name: '登录研究账号' }).waitFor();
    await page.getByLabel('手机号码').waitFor();
    await page.getByRole('button', { name: /Google/ }).waitFor();
  } finally {
    chunk.resolve();
  }
});

journey('both portrait formats decode with the same bounded dimensions', async page => {
  await home(page);
  const sizes = await page.evaluate(async () => Promise.all(['jpg', 'webp'].map(async ext => {
    const image = new Image();
    image.src = `/assets/portraits/portrait_jensen_huang_1795855778701.${ext}`;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  })));
  assert.deepEqual(sizes[0], sizes[1]);
  assert.ok(sizes[0].every(px => px > 0 && px <= 256));
});
