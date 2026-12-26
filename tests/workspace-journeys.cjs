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
const brief = (date = dates[0], domains = '', crawl = {}) => ({ date, generatedAt: now, timeZone: 'Asia/Shanghai', scopeSummary: `简报范围 ${date} ${domains}`.trim(), availableDates: dates, aiAvailable: true, aiSnapshot: null, unreadCount: 0, recent24hCount: 0, recent72hCount: 0, newItems: [], recentHighlights: [], forecastCalendar: { upcoming30d: [], upcoming30dTotal: 0, overdueUnverified: [], overdueUnverifiedTotal: 0, recentlyVerified: [] }, conflictRadar: [], stanceShifts: [{ leaderId: leader.id, leaderName: leader.name, domainTag: domain, earlierYear: 2025, laterYear: 2026, earlierViewpointId: 'earlier-fixture', earlierSummary: 'Earlier stance', laterSummary: 'Later stance', viewpointId: vp.id, shiftAnalysis: '' }], domainHeat: [], bridgeAlerts: [], crawlSummary: { enabled: true, scheduleHourUtc8: 8, scheduledRun: { status: 'completed', itemsPublished: 2, leadersFailed: 0 }, lastPublishedAt: now, ...crawl } });
const full = { ...vp, source: { ...vp.source, rawText: `Before. ${vp.evidenceQuote} After.` } };
const show = (page, s) => page.getByText(s, { exact: true }).waitFor();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const response = (page, path, method = 'GET') => page.waitForResponse(r => new URL(r.url()).pathname === path && r.request().method() === method);
const hold = () => Promise.withResolvers();
const painted = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const ok = (route, json) => route.fulfill({ json });
const fail = (route, error) => route.fulfill({ status: 500, json: { error } });

async function expectArchivedSourceLink(drawer, url) {
  const link = drawer.getByRole('link', { name: '查看来源链接', exact: true });
  await link.waitFor();
  assert.equal(await link.getAttribute('href'), url);
}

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
  await page.getByRole('heading', { name: '近期异动流', exact: true }).waitFor();
}

async function openBriefing(page, name = '今日 3 分钟早报') {
  await button(page, name).click();
  const dialog = page.getByRole('dialog', { name, exact: true });
  await dialog.waitFor();
  return dialog;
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

const recordedFeedGate = hold();
const xViewpoint = { ...vp, summary: 'X 电力容量预测', source: { ...vp.source, platform: 'x', sourceUrl: 'https://x.com/fixture/status/123' } };
journey('source and date-basis changes keep the selected time range', async page => {
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await show(page, '共 21 条');
  const source = page.getByLabel('按信源类型筛选');
  assert.equal(await source.isVisible(), true);
  const xRequest = page.waitForRequest(r => {
    const url = new URL(r.url());
    return url.pathname === '/api/viewpoints' && url.searchParams.get('platform') === 'x';
  });
  await source.selectOption('x');
  assert.equal(new URL((await xRequest).url()).searchParams.get('days'), '7');
  const results = page.getByRole('region', { name: '观点列表' });
  await results.getByText('共 1 条', { exact: true }).waitFor();
  await button(results, xViewpoint.summary).waitFor();
  assert.equal(await button(page, '按原文日期').getAttribute('aria-pressed'), 'true');
  assert.equal(await button(page, '近 7 天').getAttribute('aria-pressed'), 'true');
  await button(page, '高级筛选').click();
  const reviewRequest = page.waitForRequest(r => new URL(r.url()).searchParams.get('verification') === 'reviewed');
  await page.getByLabel('预测复盘状态').selectOption('reviewed');
  const reviewQuery = new URL((await reviewRequest).url()).searchParams;
  assert.equal(reviewQuery.get('days'), '7');
  assert.equal(reviewQuery.get('platform'), 'x');
  await button(results, xViewpoint.summary).waitFor();
  const recordedRequest = page.waitForRequest(r => new URL(r.url()).searchParams.get('dateBasis') === 'recorded');
  try {
    await button(page, '按入库日期').click();
    const query = new URL((await recordedRequest).url()).searchParams;
    assert.equal(query.get('platform'), 'x');
    assert.equal(query.get('days'), '7');
    assert.equal(query.get('verification'), 'reviewed');
    assert.equal(query.get('page'), '1');
    await results.getByText('加载中…', { exact: true }).waitFor();
    assert.equal(await button(results, xViewpoint.summary).isVisible(), false);
    recordedFeedGate.resolve();
    await results.getByText('共 0 条', { exact: true }).waitFor();
    await results.getByText('当前筛选条件下暂无符合条件的观点记录').waitFor();
    assert.equal(await source.inputValue(), 'x');
    assert.equal(await button(page, '近 7 天').getAttribute('aria-pressed'), 'true');
  } finally {
    recordedFeedGate.resolve();
  }
}, { '/api/viewpoints': async (route, url) => {
  if (url.searchParams.get('dateBasis') === 'recorded') {
    await recordedFeedGate.promise;
    return ok(route, { viewpoints: [], total: 0 });
  }
  return url.searchParams.get('platform') === 'x'
    ? ok(route, { viewpoints: [xViewpoint], total: 1 }) : ok(route, { viewpoints: [vp], total: 21 });
} });

journey('mobile brings reading and topic navigation above low-frequency filters', async page => {
  await home(page);
  const results = page.getByRole('region', { name: '观点列表' });
  const summary = button(results, vp.summary);
  await summary.waitFor();
  await painted(page);
  assert.ok((await summary.boundingBox()).y < 470, 'first summary should begin above 470px at 390×844');
  assert.equal(await page.getByLabel('按赛道筛选').isVisible(), false);
  await button(page, '高级筛选').click();
  await page.getByLabel('按赛道筛选').waitFor();
  await page.getByLabel('按信源类型筛选').selectOption('x');
  await button(page, '查看结果').click();
  await results.getByText('共 1 条', { exact: true }).waitFor();
  await results.and(page.locator(':focus')).waitFor();
  await button(results, xViewpoint.summary).waitFor();
  await page.getByText('X 帖子', { exact: true }).filter({ visible: true }).first().waitFor();
  const card = results.locator('article').first();
  assert.equal(await button(card, '收藏').isVisible(), false);
  await card.getByText('更多操作', { exact: true }).click();
  await button(card, '收藏').waitFor();
  const mobileNav = page.getByRole('navigation', { name: '移动端主导航' });
  await button(mobileNav, '话题追踪').click();
  await page.getByRole('heading', { name: '话题追踪', exact: true }).waitFor();
  await button(mobileNav, '异动流').click();
  await results.getByText('共 1 条', { exact: true }).waitFor();
  assert.equal(await page.getByLabel('按信源类型筛选').inputValue(), 'x');
}, { '/api/viewpoints': (route, url) => url.searchParams.get('platform') === 'x'
  ? ok(route, { viewpoints: [xViewpoint], total: 1 }) : ok(route, { viewpoints: [vp], total: 21 }) }, { width: 390, height: 844 });

journey('on mobile, the briefing is separate and today updates open the exact recorded day', async page => {
  const requestPaths = [];
  page.on('request', req => requestPaths.push(new URL(req.url()).pathname));
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await show(page, '共 21 条');
  assert.equal(await page.getByRole('region', { name: '今日 3 分钟投研早报' }).isVisible(), false, 'briefing content should not sit above the feed');
  assert.equal(requestPaths.includes('/api/daily-briefing'), false);
  const results = page.getByRole('region', { name: '观点列表' });
  const firstCard = await button(results, vp.summary).boundingBox();
  assert.ok(firstCard && firstCard.y + firstCard.height < 844, 'the first result should be on screen without scrolling');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  const search = page.getByRole('searchbox', { name: '搜索观点' });
  await search.fill('电力');
  await show(page, '共 8 条');
  const entry = button(page, '今日 3 分钟早报');
  const before = await page.evaluate(() => { window.scrollTo({ top: 16, behavior: 'instant' }); return scrollY; });
  assert.ok(before > 0, 'the page must be scrolled before checking restoration');
  await entry.click();
  const briefing = page.getByRole('dialog', { name: '今日 3 分钟早报' });
  await briefing.getByLabel('选择早报日期').waitFor();
  await page.keyboard.press('Escape');
  await briefing.waitFor({ state: 'hidden' });
  assert.equal(await entry.evaluate(el => document.activeElement === el), true);
  assert.equal(await search.inputValue(), '电力');
  assert.equal(await page.evaluate(() => scrollY), before);
  await entry.click();
  const requested = page.waitForRequest(r => {
    const url = new URL(r.url());
    return url.pathname === '/api/viewpoints' && url.searchParams.get('day') === dates[0] && url.searchParams.get('dateBasis') === 'recorded';
  });
  await button(briefing, '今日入库 3 条').click();
  await requested;
  await briefing.waitFor({ state: 'hidden' });
  await results.getByText('共 3 条', { exact: true }).waitFor();
  assert.equal(await button(page, '按入库日期').getAttribute('aria-pressed'), 'true');
  assert.equal(await results.evaluate(el => document.activeElement === el), true);
}, {
  '/api/daily-briefing': route => ok(route, { ...brief(), recordedCount: 3 }),
  '/api/viewpoints': (route, url) => {
    const isDay = url.searchParams.has('day');
    const viewpoints = Array.from({ length: isDay ? 3 : 8 }, (_, i) => i === 0 ? vp : {
      ...vp, id: `${vp.id}-${i}`, summary: `电力样本 ${i}`,
    });
    const total = isDay || url.searchParams.has('q') ? viewpoints.length : 21;
    return ok(route, { viewpoints, total });
  },
}, { width: 390, height: 844 });

journey('briefing freshness labels describe calendar dates instead of rolling hours', async page => {
  await home(page);
  await openBriefing(page);
  const counts = page.getByRole('button', { name: /近 2 \/ 4 个自然日/ });
  await counts.waitFor();
  assert.match(await counts.innerText(), /4\s*\/\s*18/);
  assert.equal(await counts.getAttribute('title'), '按北京时间，含所选日期');
  await button(page, '关闭早报').click();
  await button(page, '切换中英文').click();
  await openBriefing(page, 'Daily 3-Minute Briefing');
  await page.getByRole('button', { name: /Last 2 \/ 4 calendar days/ }).waitFor();
}, { '/api/daily-briefing': route => ok(route, { ...brief(), recent24hCount: 4, recent72hCount: 18 }) });

const dateGate = hold();
journey('UX P1 a short mobile viewport keeps menu controls usable and restores focus after sign-in', async page => {
  await home(page);
  const trigger = page.locator('button[aria-label="打开菜单"]');
  await trigger.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('dialog', { name: '工作台菜单' });
  await menu.waitFor();
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
  await page.getByText('双人 PK 对比', { exact: true }).evaluate(el => el.focus());
  assert.equal(await menu.evaluate(el => el.contains(document.activeElement)), true);
  const signIn = button(menu, '登录 / 手机号注册');
  const theme = button(menu, '暗黑');
  for (const control of [signIn, theme]) {
    const box = await control.boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= 568, 'account and theme controls are within the viewport');
  }
  const pk = button(menu, '发起双人 PK 对比');
  await pk.focus();
  await page.keyboard.press('Tab');
  assert.equal(await menu.evaluate(el => el.contains(document.activeElement)), true);
  await theme.click();
  await page.waitForFunction(() => document.documentElement.classList.contains('dark'));
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(el => document.activeElement === el), true);
  await trigger.click();
  await signIn.click();
  const auth = page.getByRole('dialog', { name: '登录研究账号' });
  await auth.waitFor();
  assert.equal(await page.getByRole('dialog').count(), 1);
  await page.keyboard.press('Escape');
  await auth.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(el => document.activeElement === el), true);
  await trigger.click();
  await signIn.click();
  await auth.getByLabel('手机号码').fill('4155550199');
  await auth.getByLabel('登录密码').fill('fixture-password');
  await button(auth.locator('form'), '手机号登录').click();
  await auth.waitFor({ state: 'hidden' });
  await trigger.click();
  const signOut = menu.getByTitle('退出登录', { exact: true });
  await signOut.waitFor();
  const logoutBox = await signOut.boundingBox();
  assert.ok(logoutBox.y >= 0 && logoutBox.y + logoutBox.height <= 568);
  await signOut.click();
  await menu.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(el => document.activeElement === el), true);
  await trigger.click();
  await menu.waitFor();
  await page.setViewportSize({ width: 1280, height: 620 });
  await menu.waitFor({ state: 'hidden' });
  await button(page, '双人 PK 对比').waitFor();
}, {}, { width: 375, height: 568 });

journey('UX P2 today and yesterday use two Beijing calendar days in both languages', async page => {
  await home(page);
  const request = basis => page.waitForRequest(r => {
    const url = new URL(r.url());
    return url.pathname === '/api/viewpoints' && url.searchParams.get('days') === '2' && (url.searchParams.get('dateBasis') ?? 'source') === basis;
  });
  const calendar = button(page, '今天和昨天');
  await calendar.waitFor();
  await Promise.all([request('source'), calendar.click()]);
  await Promise.all([request('recorded'), button(page, '按入库日期').click()]);
  assert.equal(await calendar.getAttribute('aria-pressed'), 'true');
  await button(page, '打开菜单').click();
  await button(page, 'English').click();
  await button(page, 'Close sidebar').click();
  assert.equal(await button(page, 'Today and Yesterday').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}, {}, { width: 375, height: 568 });

journey('a late briefing GET cannot replace the latest date', async page => {
  await home(page);
  await openBriefing(page);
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
  await openBriefing(page);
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
  await openBriefing(page);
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
  const briefing = await openBriefing(page);
  await briefing.getByRole('tab', { name: /分歧与转向/ }).click();
  const trigger = button(briefing, '[2025] Earlier stance');
  await trigger.press('Enter');
  const alert = briefing.getByRole('alert').filter({ hasText: '无法打开原声溯源' });
  await alert.getByRole('button', { name: '重试' }).press('Enter');
  await expectArchivedSourceLink(page.getByRole('dialog', { name: '原声溯源抽屉' }), vp.source.sourceUrl);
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
  await expectArchivedSourceLink(drawer, vp.source.sourceUrl);
  const error = drawer.getByRole('alert').filter({ hasText: '原始上下文加载失败' });
  await error.waitFor();
  assert.ok(await drawer.getByText(vp.evidenceQuote, { exact: true }).count() > 0);
  await error.getByRole('button', { name: '重试' }).click();
  await drawer.getByText('Before.', { exact: false }).waitFor();
  await page.keyboard.press('Escape');
  await drawer.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(el => document.activeElement === el), true);
}, { [vpUrl]: (() => { let n = 0; return route => ++n === 1 ? fail(route, '模拟全文失败') : ok(route, { viewpoint: full }); })() }, { width: 390, height: 720 });

const newsVp = {
  ...vp, evidenceQuote: 'He said companies should submit safety evaluations before release.',
  source: { ...vp.source, platform: 'news' },
};
const newsFeed = { '/api/viewpoints': route => ok(route, { viewpoints: [newsVp], total: 1 }) };

journey('news paraphrases remain readable and keep their attribution when copied', async page => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await home(page);
  await button(page, '原声溯源').click();
  const drawer = page.getByRole('dialog', { name: '原声溯源抽屉' });
  await drawer.getByText('媒体转述', { exact: true }).waitFor();
  assert.equal(await drawer.getByText('原文节选', { exact: true }).count(), 0);
  await button(drawer, '复制摘录').click();
  await button(drawer, '已复制摘录').waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `媒体转述：${newsVp.evidenceQuote}`);
  await expectArchivedSourceLink(drawer, newsVp.source.sourceUrl);
}, newsFeed);

journey('the profile timeline does not present media paraphrases as verbatim quotations', async page => {
  await home(page);
  await button(page, '原声溯源').click();
  const drawer = page.getByRole('dialog', { name: '原声溯源抽屉' });
  await button(drawer, '进入大佬主页').click();
  const timeline = page.locator('section').filter({ has: page.getByRole('heading', { name: /观点演变时间线/ }) });
  const excerpt = timeline.locator('blockquote');
  await excerpt.waitFor();
  assert.equal(await excerpt.innerText(), newsVp.evidenceQuote);
  assert.equal(await timeline.getByText('媒体转述', { exact: true }).count(), 1);
  assert.equal(await timeline.getByText('1 条原话', { exact: true }).count(), 0);
}, { ...newsFeed, [`/api/leaders/${leader.id}`]: route => ok(route, {
  leader, allViewpoints: [newsVp], evolutionByDomain: { [domain]: [{ year: 2026, viewpoints: [newsVp] }] },
  forecastTimeline: { asOf: dates[0], windows: [], expired: [], undated: [], beyond: [], unverified: [] },
  trackRecord: { totalCalibrated: 0, fulfilled: 0, partiallyMet: 0, delayed: 0, falsified: 0, pending: 1, calibratedViewpoints: [] },
}) });

journey('old notebook saves display media attribution without changing personal notes', async page => {
  await home(page);
  await signIn(page);
  await button(page, '个人研报本').click();
  await page.getByRole('heading', { name: '旧收藏报道' }).waitFor();
  assert.equal(await page.getByText(/媒体转述：He said/).count(), 1);
  assert.equal(await page.getByText(/原声证据：“He said/).count(), 0);
  await button(page, '编辑笔记').click();
  assert.equal(await page.getByPlaceholder('写下你的判断、质疑或投资推演...').inputValue(), '我的判断：尚需查找官方记录。');
}, { '/api/notebooks': route => ok(route, { notebooks: [{ ...notebook, items: [{
  id: 'old-item', itemType: 'viewpoint', viewpoint: newsVp, viewpointId: newsVp.id, title: '旧收藏报道',
  excerpt: `${newsVp.summary}\n原声证据：“${newsVp.evidenceQuote}”`, personalNote: '我的判断：尚需查找官方记录。',
  createdAt: now, metadata: {}, notebookId: notebook.id,
}] }] }) });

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
  await expectArchivedSourceLink(drawer, vp.source.sourceUrl);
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
  await openBriefing(page);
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
  assert.equal(await page.getByRole('dialog', { name: '原声溯源抽屉' }).count(), 0);
}, { [earlierId]: async route => { await changeScopeGate.promise; return ok(route, { viewpoint: full }); } });

journey('the drawer does not mix a new source body with the previous source link', async page => {
  await home(page);
  await button(page, '原声溯源').click();
  const drawer = page.getByRole('dialog', { name: '原声溯源抽屉' });
  await drawer.getByRole('status').filter({ hasText: '信源已变更' }).waitFor();
  await expectArchivedSourceLink(drawer, vp.source.sourceUrl);
  assert.equal(await drawer.getByText('A different source body.').count(), 0);
}, { [vpUrl]: route => ok(route, { viewpoint: { ...full, source: { ...full.source, sourceUrl: 'https://example.com/updated', rawText: 'A different source body.' } } }) });

const watchReloadGate = hold();
let watchReads = 0;
let cloudDomains = [];
journey('same-account re-login waits for an already-sent save and blocks premature AI generation', async page => {
  await home(page);
  await signIn(page);
  await openBriefing(page);
  await button(page, '订阅配置').click();
  const first = page.waitForRequest(r => new URL(r.url()).pathname === '/api/watchlist' && r.method() === 'PUT');
  await button(page, '能源').click();
  await first;
  await button(page, '关闭早报').click();
  await page.getByTitle('退出登录', { exact: true }).click();
  await signIn(page, false);
  await openBriefing(page);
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

journey('the briefing separates the selected day’s scheduled outcome from the most recent publication', async page => {
  await home(page);
  await openBriefing(page);
  await show(page, '本日定时采集失败');
  await show(page, '本日定时任务累计发布 3 条');
  await show(page, '本日补跑已结束，仍有采集未完成');
  await show(page, '全站最近自动发布：2026-12-07');
  const picker = page.getByLabel('选择早报日期');
  await picker.selectOption(dates[1]);
  await show(page, '按原文日期回看，含后续补录');
  await show(page, '当日定时采集完成，本轮无新增');
  await show(page, '截至当日最近自动发布：2026-12-05');
  assert.equal(await page.getByText('每日 08:00 定时采集', { exact: true }).count(), 0);
  await picker.selectOption(dates[2]);
  await show(page, '当日没有定时采集记录');
  assert.equal(await page.getByText('全站最近自动发布：2026-12-07', { exact: true }).count(), 0);
}, { '/api/daily-briefing': (route, url) => {
  const date = url.searchParams.get('date') || dates[0];
  const states = {
    [dates[0]]: { scheduledRun: { status: 'failed', itemsPublished: 0, leadersFailed: 3 }, scheduledPublishedTotal: 3, retryState: 'exhausted' },
    [dates[1]]: { scheduledRun: { status: 'completed', itemsPublished: 0, leadersFailed: 0 }, scheduledPublishedTotal: 0, lastPublishedAt: '2026-12-05T09:00:00+08:00' },
    [dates[2]]: { scheduledRun: null, lastPublishedAt: null },
  };
  return ok(route, brief(date, '', states[date]));
} });

journey('a paused crawler reports failure without promising a retry', async page => {
  await home(page);
  await openBriefing(page);
  await show(page, '定时采集已暂停');
  await show(page, '本日定时采集失败');
  assert.equal(await page.getByText('可补跑，视采集服务可用性而定', { exact: true }).count(), 0);
}, { '/api/daily-briefing': (route, url) => ok(route, brief(url.searchParams.get('date') || undefined, '', { enabled: false, scheduledRun: { status: 'failed', itemsPublished: 0, leadersFailed: 1 }, retryState: 'eligible', lastPublishedAt: null })) });

const unreadItems = Array.from({ length: 13 }, (_, i) => ({ ...vp, id: `unread-${i+1}`, summary: `未读样本 ${i+1}` }));
const lateUnread = { ...vp, id: 'unread-late', createdAt: '2026-12-07T00:59:00.000Z', summary: '晚提交的未读观点' };
let latePublished = false;
journey('expanding and acknowledging a briefing does not mark an unseen late commit as read', async page => {
  await page.addInitScript(() => {
    const key = 'bigold_briefing_last_read_v1';
    if (!localStorage.getItem(key)) localStorage.setItem(key, '2026-12-06T13:00:00.000Z');
  });
  await home(page);
  await openBriefing(page);
  await button(page, '未读样本 6').waitFor();
  assert.equal(await button(page, '未读样本 7').isVisible(), false);
  assert.equal(await page.getByRole('button', { name: /全部标为已读/ }).isVisible(), false);
  await button(page, '展开全部 13 条未读').click();
  await button(page, '未读样本 13').waitFor();
  await button(page, '全部标为已读').click();
  await button(page, '全部标为已读').waitFor({ state: 'hidden' });
  latePublished = true;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await openBriefing(page);
  await button(page, '晚提交的未读观点').waitFor();
  assert.equal(await button(page, '未读样本 1').count(), 0, 'only the visible IDs were saved and stay read after reload');
}, { '/api/daily-briefing': (route, url) => {
  // Emulate the old API's cursor: the later commit predates the timestamp advanced by the client.
  const markedByTime = url.searchParams.get('since') === '2026-12-07T01:00:00.000Z';
  const items = markedByTime ? [] : latePublished ? [lateUnread, ...unreadItems] : unreadItems;
  return ok(route, { ...brief(), newItems: items, unreadCount: items.length });
} });

journey('a failed notebook load is not an empty library and has a working retry', async page => {
  await home(page);
  await signIn(page);
  await button(page, '个人研报本').click();
  const alert = page.getByRole('alert').filter({ hasText: '云端研报加载失败' });
  await alert.waitFor();
  assert.equal(await page.getByText(/暂无研报主题/).count(), 0);
  await alert.getByRole('button', { name: '重试加载研报' }).click();
  await page.getByRole('button', { name: /云端研报本样本/ }).waitFor();
  await alert.waitFor({ state: 'hidden' });
}, { '/api/notebooks': (() => { let reads = 0; return route => ++reads === 1 ? fail(route, '模拟研报失败') : ok(route, { notebooks: [notebook] }); })() });

journey('a legacy unauthenticated notebook response is a load failure, not grounds to create a starter', async page => {
  await home(page);
  await signIn(page);
  await button(page, '个人研报本').click();
  const alert = page.getByRole('alert').filter({ hasText: '云端研报加载失败' });
  await alert.waitFor();
  assert.equal(await page.getByText(/暂无研报主题/).count(), 0);
  await alert.getByRole('button', { name: '重试加载研报' }).click();
  await page.getByRole('button', { name: /云端研报本样本/ }).waitFor();
}, { '/api/notebooks': (() => {
  let reads = 0;
  return (route, _url, req) => req.method() !== 'GET'
    ? ok(route, { notebook: { ...notebook, title: '误创建的空研报' } })
    : ++reads === 1 ? ok(route, { notebooks: [], persisted: false }) : ok(route, { notebooks: [notebook], persisted: true });
})() });

journey('retry can finish initializing an empty cloud library after the starter write fails', async page => {
  await home(page);
  await signIn(page);
  await button(page, '个人研报本').click();
  const retry = page.getByRole('button', { name: '重试加载研报' });
  await retry.click();
  await page.getByRole('button', { name: /云端研报本样本/ }).waitFor();
  await retry.waitFor({ state: 'hidden' });
}, { '/api/notebooks': (() => {
  let writes = 0;
  return (route, url, req) => req.method() === 'GET'
    ? ok(route, { notebooks: [] })
    : ++writes === 1 ? fail(route, '模拟首本保存失败') : ok(route, { notebook });
})() });

journey('a watchlist failure does not hide successfully loaded cloud notebooks', async page => {
  await home(page);
  await signIn(page);
  await button(page, '个人研报本').click();
  await page.getByRole('button', { name: /云端研报本样本/ }).waitFor();
  assert.equal(await page.getByText('云端研报加载失败', { exact: true }).count(), 0);
}, { '/api/watchlist': route => fail(route, '模拟关注加载失败') });

const adminRun = (over = {}) => ({ id: 'run-1', trigger: 'scheduled', mode: 'auto_publish', status: 'completed', leadersScanned: 6, leadersFailed: 0, lookbackDays: 3, itemsDiscovered: 4, itemsPublished: 3, itemsQueued: 1, itemsDeduplicated: 0, itemsRejected: 0, errorMessage: null, details: [], startedAt: now, finishedAt: now, ...over });
const adminCandidate = { id: 'cand-1', runId: 'run-partial', leaderId: leader.id, leaderName: leader.name, leaderNameCn: null, leaderCompany: leader.company, leaderAvatarUrl: null, leaderAvatarInitials: 'FL', leaderAvatarTone: 'blue', status: 'pending', platform: 'x', sourceTitle: 'Fixture post', sourceUrl: 'https://example.com/post', urlVerified: false, contentVerified: false, holdReason: 'source_unreadable', publishedAt: dates[0], summary: '待核验样本', evidenceQuote: 'A quoted excerpt.', evidenceTranslation: null, domainTag: domain, viewpointType: 'prediction', timeHorizon: 'none', targetYear: null, reasoningPremise: null, publishedViewpointId: null, createdAt: now };
const adminLogRecords = [
  adminRun({ id: 'run-failed', status: 'failed', retryOfRunId: 'same-day-first-run', leadersScanned: 0, leadersFailed: 6, itemsDiscovered: 0, itemsPublished: 0, itemsQueued: 0, errorMessage: '全部 6 位人物检索失败。' }),
  adminRun({ id: 'run-partial', leadersScanned: 4, leadersFailed: 2, errorMessage: '2/6 位人物采集未完成。' }),
  adminRun({ id: 'run-retry', retryOfRunId: 'previous-try-fixture', retryOfDate: dates[1], itemsPublished: 0, itemsPublishedOnX: 0, finishedAt: `${dates[0]}T09:01:40+08:00`,
    targets: [{ leaderId: leader.id, leaderName: leader.name, leaderNameCn: null }],
    details: [{ leaderId: leader.id, leaderName: leader.name, leaderNameCn: null, status: 'completed', discovered: 1, published: 0, queued: 1, deduplicated: 0, rejected: 0,
      finishedAt: `${dates[0]}T09:01:39+08:00`, sourceChecks: [{ host: 'x.com', xPost: true, outcome: 'date_unverified', checkedAt: `${dates[0]}T09:01:20+08:00` }] }],
  }),
];
const adminState = {
  config: { enabled: true, publishMode: 'auto_publish', scheduleHourUtc8: 8, leadersPerRun: 6, lookbackDays: 1, roundRobinOffset: 0, lastScheduledDate: dates[0], focusLeaderIds: [], defaultsVersion: 2 },
  isRunning: false, activeRunId: null, hasApiKey: true, nextScheduledRunLabel: '明天 08:00（UTC+8）',
  runs: [adminLogRecords[0]],
  hasMorePending: true,
  pendingCandidates: [adminCandidate, { ...adminCandidate, id: 'cand-2', summary: '不处理这条样本' }],
};
const adminAuth = {
  '/api/admin/auth/status': route => ok(route, { mode: 'claimed', authenticatedAsAdmin: false }),
  '/api/admin/auth/login': route => ok(route, { token: 'admin-token', user: { uid: 'admin-fixture', name: '管理员', phone: null, email: null, role: 'admin', authProvider: 'admin_passcode' } }),
};
async function openAdminCrawl(page) {
  await page.clock.setFixedTime(new Date(now));
  await page.goto(`${origin}/admin`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('管理员口令 / 密码').fill('fixture-admin-passcode');
  await button(page, '验证并进入管理端').click();
  await show(page, '抓取即更新（原文核对通过）');
}

let schedulePhase = 'overdue';
journey('admin sees an overdue scheduled start, then a late completion with zero published', async page => {
  await page.clock.install({ time: new Date(now) });
  await openAdminCrawl(page);
  const status = page.getByRole('region', { name: '今日定时采集状态' });
  await status.getByRole('alert').getByText('截至 08:15 仍未启动', { exact: true }).waitFor();
  await status.getByText('请在「AI 设置」检查联网检索配置。', { exact: true }).waitFor();
  schedulePhase = 'completed_zero';
  await page.clock.fastForward(16_000);
  await status.getByText('本轮完成 · 无新增发布', { exact: true }).waitFor();
  await status.getByText('首次启动 09:00（启动已超时）', { exact: true }).waitFor();
  assert.equal(await status.getByText('截至 08:15 仍未启动', { exact: true }).count(), 0);
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, { ...adminState, scheduleToday: {
    date: dates[0], dueAt: `${dates[0]}T08:00:00+08:00`, alertAt: `${dates[0]}T08:15:00+08:00`, status: schedulePhase,
    blocker: schedulePhase === 'overdue' ? 'search_unavailable' : null,
    firstStartedAt: schedulePhase === 'overdue' ? null : now, startedLate: schedulePhase !== 'overdue',
    runId: schedulePhase === 'overdue' ? null : 'late-run', latestRunItemsPublished: schedulePhase === 'overdue' ? null : 0, retry: null,
  } }),
  '/api/admin/auto-crawl/logs': route => ok(route, { date: dates[0], page: 1, hasNext: false, runs: [] }),
}, { width: 390, height: 740 });

journey('admin can approve only the explicitly checked candidates', async page => {
  await openAdminCrawl(page);
  await page.getByRole('heading', { name: /待核验队列（人工确认）/ }).waitFor();
  await page.getByText('原文打不开（登录墙 / 反爬 / 死链）', { exact: true }).first().waitFor();
  const batch = page.getByRole('button', { name: /确认所选上线/ });
  assert.equal(await batch.isDisabled(), true);
  await page.getByRole('checkbox', { name: '选择待核验条目：待核验样本' }).check();
  const sent = page.waitForRequest(r => new URL(r.url()).pathname.endsWith('/approve-all'));
  await batch.click();
  assert.deepEqual((await sent).postDataJSON(), { ids: ['cand-1'] });
  assert.equal(await page.getByText('不处理这条样本', { exact: true }).isVisible(), true);
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, adminState),
  '/api/admin/auto-crawl/logs': route => ok(route, { date: dates[0], page: 1, hasNext: false, runs: [] }),
  '/api/admin/auto-crawl/candidates/approve-all': route => ok(route, { approved: 1, duplicates: 0, skipped: 0, failed: 0,
    items: [{ id: 'cand-1', status: 'published', viewpointId: vp.id }] }),
});

const verificationOnlyDay = '2026-12-04';
journey('admin switches between people and anonymous topic logs without mistaking an error for no work', async page => {
  await openAdminCrawl(page);
  const logs = page.getByRole('region', { name: '每日抓取同步日志' });
  await logs.getByText('该日没有抓取记录。', { exact: true }).waitFor();
  await button(page, '话题任务').click();
  const health = logs.getByRole('region', { name: '原文读取与信源健康' });
  await health.getByText('通过核验候选', { exact: true }).locator('..').getByText('1 个', { exact: true }).waitFor();
  const pendingRead = logs.locator('details').filter({ hasText: '已完成' }).first();
  await pendingRead.locator('summary').click();
  await pendingRead.getByText('发现候选 1 个', { exact: true }).waitFor();
  assert.equal(await pendingRead.getByText('无已核验新增', { exact: false }).count(), 0);
  const overview = logs.getByRole('group', { name: '当日运行概览' });
  await overview.getByText('有明细 26 次', { exact: true }).waitFor();
  await overview.getByText('异常 1 次', { exact: true }).waitFor();
  await button(overview, '查看首个异常').click();
  await logs.getByText('第 2 页', { exact: true }).waitFor();
  await logs.getByText('X 原帖：原文读取或核验受限', { exact: true }).waitFor();
  const picker = logs.getByLabel('日志日期（北京时间）');
  await picker.fill(dates[1]);
  await logs.getByRole('alert').getByText(/加载话题日志失败/).waitFor();
  assert.equal(await logs.getByText('该日未运行话题采集。', { exact: true }).count(), 0);
  await picker.fill(dates[2]);
  await logs.getByText('该日未运行话题采集。', { exact: true }).waitFor();
  await picker.fill(verificationOnlyDay);
  await logs.getByText('该日未启动检索或总结，原文核验记录见上方。', { exact: true }).waitFor();
  const sameDay = page.waitForRequest(req => {
    const url = new URL(req.url());
    return url.pathname === '/api/admin/auto-crawl/logs' && url.searchParams.get('date') === verificationOnlyDay;
  }, { timeout: 3200 });
  await button(page, '人物任务').click();
  await logs.getByText('该日没有抓取记录。', { exact: true }).waitFor();
  await sameDay;
  assert.equal(await picker.inputValue(), verificationOnlyDay);
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, adminState),
  '/api/admin/auto-crawl/logs': route => ok(route, { date: dates[0], page: 1, hasNext: false, runs: [] }),
  '/api/admin/topic-watch/logs': (route, url) => {
    const day = url.searchParams.get('date');
    if (day === dates[1]) return fail(route, '加载话题日志失败');
    const record = { startedAt: now, finishedAt: now, discovered: 0, inserted: 0, duplicates: 0, blocked: 0, coverage: [] };
    const page = Number(url.searchParams.get('page'));
    if (day !== dates[0]) return ok(route, { day, page, total: 0, attempts: 0, items: [] });
    const normal = { ...record, status: 'completed', discovered: 1,
      coverage: [{ kind: 'media', status: 'searched', reasons: {} }] };
    const restricted = { ...record, status: 'partial', discovered: 1, blocked: 1,
      coverage: [{ kind: 'x', status: 'read_limited', reasons: { timeout: 1 } }] };
    return ok(route, { day, page, total: 26, attempts: 27,
      overview: { count: 26, anomalies: 1, discovered: 26, output: 0, firstAnomalyPage: 2 },
      items: page === 1 ? Array.from({ length: 25 }, () => normal) : [restricted] });
  },
  '/api/admin/topic-watch/stats': (route, url) => {
    const day = url.searchParams.get('date');
    const ranVerification = day === dates[0] || day === verificationOnlyDay;
    return ok(route, { day, attempts: ranVerification ? 1 : 0, verified: ranVerification ? 1 : 0,
      rejected: 0, retrying: 0, restricted: 0,
      backlog: { pending: 1, retrying: 0, processing: 0 }, reasons: [], domains: [] });
  },
});

let topicStatsPhase;
let topicStatsGate;
journey('UX P1 an empty topic log never turns pending, unavailable or stale verification data into zero activity', async page => {
  topicStatsPhase = 'unavailable';
  await page.clock.install({ time: new Date(now) });
  await openAdminCrawl(page);
  await button(page, '话题任务').click();
  const logs = page.getByRole('region', { name: '每日抓取同步日志' });
  const noRun = logs.getByText('该日未运行话题采集。', { exact: true });
  const unknown = logs.getByText('该日没有检索或总结记录，原文核验情况尚未确认。', { exact: true });
  await unknown.waitFor();
  await logs.getByText(/原文核验指标暂不可用/).waitFor();
  assert.equal(await noRun.count(), 0);
  topicStatsPhase = 'verified';
  await button(logs, '刷新日志').click();
  await logs.getByText('该日未启动检索或总结，原文核验记录见上方。', { exact: true }).waitFor();
  for (const trigger of ['manual', 'automatic']) {
    topicStatsPhase = 'zero';
    await button(logs, '刷新日志').click();
    await noRun.waitFor();
    topicStatsPhase = 'unavailable';
    const gate = topicStatsGate = hold();
    try {
      const requested = page.waitForRequest(r => new URL(r.url()).pathname === '/api/admin/topic-watch/stats');
      if (trigger === 'manual') await button(logs, '刷新日志').click();
      else await page.clock.fastForward(15_001);
      await requested;
      await painted(page);
      assert.equal(await noRun.count(), 0, `${trigger} refresh must not claim zero while verification is still pending`);
      await logs.getByText(/正在刷新话题日志与原文核验指标/).waitFor();
      await logs.getByText('候选读取尝试', { exact: true }).locator('..').getByText('0 次', { exact: true }).waitFor();
    } finally {
      topicStatsGate = undefined;
      gate.resolve();
    }
    await unknown.waitFor();
    assert.equal(await noRun.count(), 0);
  }
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, adminState),
  '/api/admin/auto-crawl/logs': route => ok(route, { date: dates[0], page: 1, hasNext: false, runs: [] }),
  '/api/admin/topic-watch/logs': (route, url) => ok(route, { day: url.searchParams.get('date'), page: 1, total: 0, attempts: 0, items: [] }),
  '/api/admin/topic-watch/stats': async (route, url) => {
    const phase = topicStatsPhase;
    if (topicStatsGate) await topicStatsGate.promise;
    if (phase === 'unavailable') return route.fulfill({ status: 503, json: { error: '暂时不可用' } });
    const attempted = phase === 'verified' ? 1 : 0;
    return ok(route, { day: url.searchParams.get('date'), attempts: attempted, verified: attempted,
      rejected: 0, retrying: 0, restricted: 0,
      backlog: { pending: 0, retrying: 0, processing: 0 }, reasons: [], domains: [] });
  },
});

let mixedBatchPending = [
  { ...adminCandidate, sourceDateVerified: true },
  { ...adminState.pendingCandidates[1], sourceDateVerified: false },
];
journey('P1 admin sees mixed batch results and must enter a confirmed original date by hand', async page => {
  await openAdminCrawl(page);
  const date = page.getByLabel('原文发布日期：不处理这条样本', { exact: true });
  const confirm = button(page, '确认原文日期并上线');
  assert.equal(await date.inputValue(), '', 'a legacy date hint must not populate the input');
  assert.equal(await confirm.isDisabled(), true);
  await date.fill('2099-01-01');
  assert.equal(await confirm.isDisabled(), true, 'a future date cannot publish');
  await date.fill('');
  await page.getByRole('checkbox', { name: '选择待核验条目：待核验样本' }).check();
  await page.getByRole('checkbox', { name: '选择待核验条目：不处理这条样本' }).check();
  await page.getByRole('button', { name: /确认所选上线/ }).click();
  await show(page, '上线 1 条，重复 0 条，跳过 1 条，失败 0 条。');
  await page.getByText('请打开原文核对并补录有效的发布日期', { exact: false }).waitFor();
  await show(page, '待核验样本：已上线');
  await date.fill(dates[1]);
  const sent = page.waitForRequest(r => new URL(r.url()).pathname.endsWith('/cand-2/approve'));
  await confirm.click();
  assert.deepEqual((await sent).postDataJSON(), { confirmedSourceDate: dates[1] });
  await page.getByText('当前没有待核验条目', { exact: false }).waitFor();
  await show(page, '待核验样本：已上线');
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, { ...adminState, hasMorePending: false, pendingCandidates: mixedBatchPending }),
  '/api/admin/auto-crawl/logs': route => ok(route, { date: dates[0], page: 1, hasNext: false, runs: [] }),
  '/api/admin/auto-crawl/candidates/approve-all': route => {
    mixedBatchPending = mixedBatchPending.filter(candidate => candidate.id !== 'cand-1');
    return ok(route, { approved: 1, duplicates: 0, skipped: 1, failed: 0, items: [
      { id: 'cand-1', status: 'published', viewpointId: vp.id },
      { id: 'cand-2', status: 'skipped', reason: 'invalid_date', message: '请打开原文核对并补录有效的发布日期，日期不能晚于今天或覆盖已核实的原文日期。' },
    ] });
  },
  '/api/admin/auto-crawl/candidates/cand-2/approve': route => {
    mixedBatchPending = [];
    return ok(route, { status: 'published', viewpointId: vp.id });
  },
});

journey('daily people overview finds an anomaly on page two from a healthy first page', async page => {
  await openAdminCrawl(page);
  const logs = page.getByRole('region', { name: '每日抓取同步日志' });
  const overview = logs.getByRole('group', { name: '当日运行概览' });
  await overview.getByText('运行 16 次', { exact: true }).waitFor();
  await overview.getByText('异常 1 次', { exact: true }).waitFor();
  assert.equal(await logs.getByText('已中断', { exact: true }).count(), 0);
  await button(overview, '查看首个异常').click();
  await logs.getByText('第 2 页', { exact: true }).waitFor();
  const detail = logs.locator('details[open]').filter({ hasText: '已中断' });
  await detail.waitFor();
  assert.equal(await detail.locator('summary').evaluate(el => el === document.activeElement), true);
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, adminState),
  '/api/admin/auto-crawl/logs': (route, url) => {
    const page = Number(url.searchParams.get('page'));
    const runs = page === 1 ? Array.from({ length: 15 }, (_, index) => adminRun({ id: `healthy-${index}`, status: 'completed', leadersFailed: 0, errorMessage: null }))
      : [adminRun({ id: 'later-anomaly', status: 'interrupted' })];
    return ok(route, { date: dates[0], page, hasNext: page === 1, runs,
      overview: { count: 16, anomalies: 1, discovered: 20, output: 4, firstAnomalyPage: 2 } });
  },
}, { width: 390, height: 740 });

const pastLogs = hold();
journey('daily logs expose actual checks, pagination and retry details, and ignore older date responses', async page => {
  await openAdminCrawl(page);
  const logs = page.getByRole('region', { name: '每日抓取同步日志' });
  const picker = logs.getByLabel('日志日期（北京时间）');
  assert.equal(await picker.inputValue(), dates[0]);
  await logs.getByText('部分失败', { exact: true }).waitFor();
  await logs.getByText('采集失败', { exact: true }).click();
  await logs.getByText('定时补跑已用完，下一次定时任务将继续轮巡。', { exact: true }).waitFor();
  await logs.getByText('已完成 · 无新增发布', { exact: true }).click();
  await logs.getByText('X 原帖来源 0', { exact: true }).waitFor();
  await logs.getByText('x.com', { exact: true }).waitFor();
  await logs.getByText('X 原帖链接', { exact: true }).waitFor();
  await logs.getByText('无法核实原文发布日期', { exact: true }).waitFor();
  await logs.locator(`time[datetime="${dates[0]}T09:01:20+08:00"]`).waitFor();
  await logs.locator(`time[datetime="${dates[0]}T09:01:39+08:00"]`).waitFor();
  await logs.getByText('1 分 40 秒', { exact: true }).waitFor();
  await logs.getByRole('button', { name: `查看原轮次日期 ${dates[1]}` }).waitFor();

  await logs.getByRole('button', { name: '下一页' }).click();
  await logs.getByText('第 2 页', { exact: true }).waitFor();
  await logs.getByText('已中断', { exact: true }).waitFor();
  await logs.getByRole('button', { name: '上一页' }).click();
  await logs.getByText('第 1 页', { exact: true }).waitFor();
  const requestForPast = page.waitForRequest(r => new URL(r.url()).searchParams.get('date') === dates[1]);
  const late = page.waitForResponse(r => new URL(r.url()).searchParams.get('date') === dates[1]);
  await picker.fill(dates[1]);
  await requestForPast;
  await picker.fill(dates[2]);
  await logs.getByText('该日没有抓取记录。', { exact: true }).waitFor();
  pastLogs.resolve();
  await (await late).finished();
  await painted(page);
  assert.equal(await logs.getByText('部分失败', { exact: true }).isVisible(), false);
  assert.equal(await logs.getByText('该日没有抓取记录。', { exact: true }).isVisible(), true);
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, adminState),
  '/api/admin/auto-crawl/logs': async (route, url) => {
    const date = url.searchParams.get('date');
    const page = Number(url.searchParams.get('page'));
    if (date === dates[1]) await pastLogs.promise;
    const runs = date === dates[2] ? [] : page === 2 ? [adminRun({ status: 'interrupted' })] : adminLogRecords;
    return ok(route, { date, page, hasNext: page === 1 && date === dates[0], runs });
  },
}, { width: 390, height: 740 });

let liveLogPhase = 'running';
const liveRun = adminRun({ id: 'live-run', status: 'running', finishedAt: null, itemsPublished: 0 });
journey('live crawl logs poll and a refresh error preserves the last good record', async page => {
  await page.clock.install({ time: new Date(now) });
  await openAdminCrawl(page);
  const logs = page.getByRole('region', { name: '每日抓取同步日志' });
  await logs.getByText('执行中', { exact: true }).waitFor();
  liveLogPhase = 'error';
  await page.clock.fastForward(3000);
  const stale = logs.getByRole('alert').filter({ hasText: '当前显示上次成功加载的记录' });
  await stale.waitFor();
  assert.equal(await logs.getByText('执行中', { exact: true }).isVisible(), true);
  liveLogPhase = 'completed';
  await logs.getByRole('button', { name: '刷新日志' }).click();
  await logs.getByText('已完成', { exact: true }).waitFor();
  assert.equal(await stale.count(), 0);
}, {
  ...adminAuth,
  '/api/admin/auto-crawl/status': route => ok(route, { ...adminState, isRunning: true, activeRunId: liveRun.id, runs: [liveRun] }),
  '/api/admin/auto-crawl/logs': route => liveLogPhase === 'error'
    ? fail(route, '模拟日志加载失败')
    : ok(route, { date: dates[0], page: 1, hasNext: false,
      runs: [liveLogPhase === 'running' ? liveRun : { ...liveRun, status: 'completed', finishedAt: now, itemsPublished: 3 }],
    }),
});

const matrixScript = '**/assets/HorizonMatrixView-*.js';

journey('focusing the timeline navigation preloads its chunk without changing the selected tab', async page => {
  await home(page);
  const transfer = page.waitForRequest(req => /\/assets\/HorizonMatrixView-[^/]+\.js$/.test(new URL(req.url()).pathname), { timeout: 2500 });
  await button(page, '预测时间线').focus();
  await transfer;
  assert.equal(new URL(page.url()).searchParams.has('tab'), false);
  assert.equal(await page.getByRole('heading', { name: '近期异动流', exact: true }).isVisible(), true);
});

journey('a rejected hover preload leaves the current page and error handling intact', async page => {
  await page.route(matrixScript, route => route.abort());
  await home(page);
  const transfer = page.waitForEvent('requestfailed', { predicate: req => /\/assets\/HorizonMatrixView-[^/]+\.js$/.test(new URL(req.url()).pathname), timeout: 2500 });
  const timeline = button(page, '预测时间线');
  await timeline.hover();
  await transfer;
  await painted(page);
  assert.equal(new URL(page.url()).searchParams.has('tab'), false);
  await timeline.click();
  await page.getByRole('alert').filter({ hasText: '暂时无法打开此内容。' }).waitFor();
});

journey('the slash shortcut focuses opinion search without intercepting typing', async page => {
  await home(page);
  const search = page.getByRole('searchbox', { name: '搜索观点' });
  await page.keyboard.press('/');
  assert.equal(await search.evaluate(el => el === document.activeElement), true);
  await page.keyboard.press('/');
  assert.equal(await search.inputValue(), '/');
});

journey('slash does not move focus out of the sign-in dialog', async page => {
  await home(page);
  await button(page, '登录 / 手机号注册').click();
  const dialog = page.getByRole('dialog', { name: '登录研究账号' });
  const google = dialog.getByRole('button', { name: /Google/ });
  await google.focus();
  await page.keyboard.press('/');
  assert.equal(await google.evaluate(el => el === document.activeElement), true);
});

journey('the leaderboard expands only the reviewed rows visible after filtering', async page => {
  await home(page);
  await button(page, '预测信用榜').click();
  await button(page, 'Five Reviews').waitFor();
  await button(page, 'Four Reviews').waitFor();
  await button(page, '正式上榜(≥5)').click();
  await button(page, 'Four Reviews').waitFor({ state: 'hidden' });
  await button(page, '展开全部明细').click();
  await show(page, 'Five Reviews prediction');
  await button(page, '全部').click();
  await button(page, 'Four Reviews').waitFor();
  assert.equal(await page.getByText('Four Reviews prediction', { exact: true }).count(), 0);
}, {
  '/api/leaderboard/credibility': route => ok(route, {
    asOf: dates[0],
    summary: {
      totalLeaders: 2, leadersWithTrackRecord: 2, totalReviewedPredictions: 9,
      totalFulfilled: 9, totalPartiallyMet: 0, totalDelayed: 0, totalFalsified: 0, totalOverdueUnverified: 0,
    },
    entries: [['Five Reviews', 5], ['Four Reviews', 4]].map(([name, count]) => ({
      leader: { ...leader, id: name, name }, totalPredictions: count, upcomingCount: 0, totalReviewed: count,
      fulfilled: count, partiallyMet: 0, delayed: 0, falsified: 0, overdueUnverified: 0,
      accuracyRate: count >= 5 ? 100 : null, delayRate: count >= 5 ? 0 : null,
      reviewedItems: [{ viewpoint: { ...vp, id: name, summary: `${name} prediction` }, statusLabel: '已兑现', date: dates[0], note: 'Fixture review', url: 'https://example.com/review' }],
    })),
  }),
});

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
    await page.getByRole('heading', { name: '近期异动流', exact: true }).waitFor();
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
    await page.getByRole('heading', { name: '近期异动流', exact: true }).waitFor();
    await page.goBack();
    await page.getByRole('heading', { name: 'AI 设置', exact: true }).waitFor();
    await button(page, '观点纠偏管理').click();
    await button(page, vp.summary).click();
    await expectArchivedSourceLink(page.getByRole('dialog', { name: '原声溯源抽屉' }), vp.source.sourceUrl);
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
