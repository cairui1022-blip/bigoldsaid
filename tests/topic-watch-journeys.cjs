// Uses built assets and intercepted fixtures only. No real accounts, search or writes.
const assert = require('node:assert/strict');
const { test, before, after } = require('node:test');
const { resolve, join, sep } = require('node:path');
const { existsSync, statSync } = require('node:fs');
const { chromium } = require('playwright-core');
const origin = 'http://localhost:9174';
const dist = resolve(__dirname, '../dist');
const day = '2026-12-17', previous = '2026-12-16', now = '2026-12-17T01:00:00.000Z';
const title = '比特币的价格 / 发展预测';
const topic = { id: '00000000-0000-4000-8000-000000000011', query: title, aliases: ['BTC'], excludes: [], enabled: true, createdAt: now, updatedAt: now, rulesChangedAt: null };
const entry = { evidenceKey: 'abc', canonicalUrl: 'https://example.com/verified', sourceTitle: 'Original interview', speaker: 'Fixture Analyst', quote: 'Bitcoin adoption depends on institutional custody.', summary: '采用取决于机构托管。', publishedDay: previous, verifiedAt: now, kind: 'media', firstAddedAt: now, firstAddedDay: day, isBackfill: true, isRead: false, topics: [{ topicId: topic.id, query: title, entryId: '00000000-0000-4000-8000-000000000022', usesCurrentRule: true }] };
const earlier = { ...entry, summary: '早期判断证据', firstAddedAt: '2026-12-16T02:00:00.000Z', firstAddedDay: previous, topics: [{ ...entry.topics[0], entryId: '00000000-0000-4000-8000-000000000033' }] };
const notebook = { id: '00000000-0000-4000-8000-000000000001', title: '云端研报本样本', thesisSummary: null, domainTag: 'AI与世界模型', createdAt: now, updatedAt: now, items: [] };
const sync = { state: 'completed', lastCompletedAt: now, waitReason: null, latest: { day, status: 'completed', startedAt: now, finishedAt: now, discovered: 2, inserted: 1, duplicates: 0, blocked: 1, coverage: [{ kind: 'media', from: previous, to: day, gap: null, status: 'searched', searched: true, reasons: {} }] } };
const snapshot = { generatedAt: now, truncated: false, highlights: [{ aspect: '长期发展', kind: 'change', text: entry.quote, evidenceIds: [earlier.topics[0].entryId] }] };
const perspectiveStatements = [
  { id: 'statement-a', speaker: 'Fixture Analyst', quote: entry.quote, summary: entry.summary,
    publishedDay: previous, firstAddedDay: day, kind: 'media', sourceTitle: 'Original interview',
    entryId: earlier.topics[0].entryId, duplicateCount: 1, sourceCount: 1, isCurrentRule: true },
  { id: 'statement-b', speaker: 'Second Analyst', quote: 'Institutional custody should expand Bitcoin adoption.',
    summary: '机构托管将扩大比特币采用。', publishedDay: previous, firstAddedDay: day, kind: 'official', sourceTitle: 'Research paper',
    entryId: earlier.topics[0].entryId, duplicateCount: 1, sourceCount: 1, isCurrentRule: true },
];
const perspectivesResponse = range => ({
  topicId: topic.id, query: title, range, fromDay: range === '7d' ? '2026-12-11' : range === '30d' ? '2026-11-18' : null,
  generatedAt: now, semanticState: 'ready', truncated: false, totalEntries: 2, totalStatements: 2, analyzedStatements: 2,
  counts: { speakers: 2, statements: 2, sources: 2, groups: 1, groupedStatements: 2, ungroupedStatements: 0 },
  statements: perspectiveStatements,
  speakers: [{ speaker: 'Fixture Analyst', statementIds: ['statement-a'], latestFirstAddedDay: day },
    { speaker: 'Second Analyst', statementIds: ['statement-b'], latestFirstAddedDay: day }],
  groups: [{ id: 'perspective-1', label: '机构托管推动采用', speakerCount: 2, statementCount: 2, sourceCount: 2,
    sourceReferenceCount: 2, independentSourceWarning: false, statementIds: ['statement-a', 'statement-b'],
    statements: perspectiveStatements }],
});
const button = (p, name) => p.getByRole('button', { name, exact: true });
const text = (p, s) => p.getByText(s, { exact: true });
const api = (r, data) => r.fulfill({ json: data });
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN, headless: true }); });
after(async () => { await browser?.close(); });

function journey(name, steps, options = {}) {
  test(name, { timeout: 20000 }, async () => {
    const context = await browser.newContext({ serviceWorkers: 'block', viewport: options.viewport || { width: 1280, height: 760 } });
    const page = await context.newPage();
    page.setDefaultTimeout(3500);
    await page.clock.setFixedTime(new Date(now));
    const state = { topics: [], content: false, privateCalls: 0, saves: 0, read: false, availability: 'ready', perspectiveRange: '' };
    const errors = [];
    const apiResponses = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (new URL(response.url()).pathname.startsWith('/api/')) apiResponses.push(`${response.status()} ${response.url()}`); });
    await context.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url()), path = url.pathname;
      if (url.origin !== origin) return route.abort();
      if (!path.startsWith('/api/')) {
        const file = resolve(dist, `.${path}`);
        if (file.startsWith(`${dist}${sep}`) && existsSync(file) && statSync(file).isFile()) return route.fulfill({ path: file });
        return route.fulfill({ path: join(dist, 'index.html'), contentType: 'text/html' });
      }
      if (path === '/api/auth/phone/login') {
        const isB = request.postDataJSON().phone.endsWith('1998');
        const uid = isB ? 'B' : 'A';
        return api(route, { token: `token-${uid}`, user: { uid, name: `测试账号${uid}`, phone: `+1415555${isB ? '1998' : '1999'}`, email: null, role: 'user', authProvider: 'phone' } });
      }
      if (path === '/api/watchlist') return api(route, { leaderIds: [], domains: [] });
      if (path === '/api/leaders') return api(route, { leaders: [] });
      if (path === '/api/notebooks' && request.method() === 'GET') return api(route, { notebooks: [notebook], persisted: true });
      if (path.startsWith('/api/topics')) {
        state.privateCalls++;
        if (options.override && await options.override(route, url, state)) return;
        if (!request.headers().authorization) return route.fulfill({ status: 401 });
        if (path === '/api/topics' && request.method() === 'GET') return api(route, { topics: state.topics, availability: state.availability });
        if (path === '/api/topics' && request.method() === 'POST') {
          state.saves++;
          const made = { ...topic, ...request.postDataJSON() };
          state.topics = [made];
          return route.fulfill({ status: 201, json: { topic: made } });
        }
        if (path === `/api/topics/${topic.id}` && request.method() === 'PATCH') {
          state.topics = [{ ...state.topics[0], ...request.postDataJSON() }];
          return api(route, { topic: state.topics[0] });
        }
        if (path === `/api/topics/${topic.id}` && request.method() === 'DELETE') {
          state.topics = []; state.content = false; return route.fulfill({ status: 204 });
        }
        if (path === '/api/topics/feed') {
          const items = state.content && !(state.read && url.searchParams.get('scope') === 'unread') ? [{ ...entry, isRead: state.read }] : [];
          return api(route, { items, page: 1, total: items.length });
        }
        if (path === '/api/topics/read') {
          assert.deepEqual(request.postDataJSON().items, [{ topicId: topic.id, entryId: entry.topics[0].entryId }]);
          state.read = true; return api(route, { updated: 1 });
        }
        if (path === `/api/topics/${topic.id}/perspectives`) {
          state.perspectiveRange = url.searchParams.get('range') || '';
          return api(route, perspectivesResponse(state.perspectiveRange));
        }
        if (path.endsWith('/day')) return api(route, { analysis: { day, state: state.content ? 'failed' : 'waiting', lastGood: state.content ? snapshot : null, retryPending: state.topics[0]?.enabled !== false }, sync: state.topics[0]?.enabled === false ? { ...sync, state: 'paused' } : state.content ? sync : { state: 'waiting_first', lastCompletedAt: null, latest: null, waitReason: null } });
        if (path.endsWith(earlier.topics[0].entryId)) return api(route, { item: earlier });
      }
      return route.fulfill({ status: 404, json: { error: 'No fixture for this request' } });
    });
    try {
      await page.goto(`${origin}/?tab=topics`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('heading', { name: '话题追踪', exact: true }).waitFor();
      await steps(page, state);
      assert.deepEqual(errors, []);
    } catch (error) {
      console.error(`API responses:\n${apiResponses.join('\n')}\nRendered content:\n${await page.locator('body').innerText()}\nPage errors: ${errors.join(', ')}`);
      throw error;
    } finally { await context.close(); }
  });
}

async function signIn(page, isB = false) {
  await button(page, '登录后开始追踪').click();
  const dialog = page.getByRole('dialog', { name: '登录研究账号', exact: true });
  await dialog.getByLabel('手机号码').fill(isB ? '4155551998' : '4155551999');
  await dialog.getByLabel('登录密码').fill('fixture-password');
  const response = page.waitForResponse(r => new URL(r.url()).pathname === '/api/auth/phone/login');
  await dialog.locator('form').getByRole('button', { name: '手机号登录', exact: true }).click();
  const signedIn = await response;
  assert.equal(signedIn.status(), 200);
  assert.equal((await signedIn.json()).user.uid, isB ? 'B' : 'A');
  await dialog.waitFor({ state: 'hidden' });
  await button(page, '新增话题').waitFor();
}

journey('live progress exposes actual counters and never calls restricted coverage zero updates', async (page, state) => {
  state.topics = [topic];
  await signIn(page);
  await page.getByLabel('筛选话题').selectOption(topic.id);
  const progress = page.getByRole('region', { name: '话题同步状态' });
  await progress.getByText('本轮发现候选').waitFor();
  await progress.getByText('本轮发现候选').locator('..').getByText('12', { exact: true }).waitFor();
  await progress.getByText('已核验入池', { exact: true }).locator('..').getByText('0', { exact: true }).waitFor();
  const pool = page.getByRole('region', { name: '关注池观点' });
  await pool.getByText(/部分来源读取或核验受限/).waitFor();
  assert.equal(await pool.getByText('本轮无已核验新增。', { exact: true }).count(), 0);
  await pool.getByRole('button', { name: '查看历史观点' }).click();
  assert.equal(await button(page, '历史').getAttribute('aria-pressed'), 'true');
}, { override: async (route, url) => {
  if (!url.pathname.endsWith('/day')) return false;
  await api(route, { sync: { ...sync, latest: { ...sync.latest, discovered: 12, inserted: 0, coverage: [
    { ...sync.latest.coverage[0], status: 'read_limited' },
  ] } }, analysis: { day, state: 'empty', lastGood: null, retryPending: false } });
  return true;
} });

for (const [caseName, coverage, blocked, notice] of [
  ['searched with unverified candidates', sync.latest.coverage, 2, '有候选未通过或无法核验'],
  ['searched with a historical gap', [{ ...sync.latest.coverage[0], gap: { from: '2026-12-01', to: '2026-12-15' } }], 0, '存在未补采时段'],
]) {
  journey(`${caseName} is not mistaken for full coverage in overview, pool or summary`, async (page, state) => {
    state.topics = [topic];
    await signIn(page);
    const overview = page.getByRole('region', { name: '全部话题同步状态' });
    await text(overview, notice).waitFor();
    await button(overview, title).click();
    const pool = page.getByRole('region', { name: '关注池观点' });
    const progress = page.getByRole('region', { name: '话题同步状态' });
    await pool.getByText(new RegExp(notice)).waitFor();
    await progress.getByText(new RegExp(notice)).waitFor();
    await button(page, '总结结论').click();
    const summary = page.getByRole('region', { name: '话题总结结论' });
    await summary.getByText(new RegExp(notice)).waitFor();
    assert.equal(await summary.getByText(/本轮已完成抓取/).count(), 0);
  }, { override: async (route, url) => {
    if (!url.pathname.endsWith('/day')) return false;
    await api(route, { sync: { ...sync, latest: { ...sync.latest, discovered: blocked, inserted: 0, blocked, coverage } },
      analysis: { day, state: 'empty', lastGood: null, retryPending: false } });
    return true;
  } });
}

journey('guest sees an explanation but no private requests', async (page, state) => {
  await button(page, '登录后开始追踪').waitFor();
  assert.equal(state.privateCalls, 0);
});

journey('create, follow a daily update, inspect an earlier citation, mark read, pause and delete', async (page, state) => {
  await signIn(page);
  await button(page, '新增话题').click();
  await page.getByLabel('我想追踪').fill(title);
  await page.getByLabel('同义词（可选）').fill('BTC');
  await button(page, '保存并开始追踪').click();
  await page.getByRole('region', { name: '关注池观点' }).waitFor();
  assert.equal(await page.getByLabel('筛选话题').inputValue(), topic.id);
  assert.equal(await button(page, '今日新增').getAttribute('aria-pressed'), 'true');
  assert.equal(state.saves, 1);
  await button(page, '总结结论').click();
  await text(page, '首轮公开搜源已进入队列，开始后会自动完成核验并在此输出总结结论。').waitFor();
  state.content = true;
  await button(page, '刷新关注池').click();
  const progress = page.getByRole('region', { name: '话题同步状态' });
  const details = progress.getByText('查看信源明细', { exact: false });
  await details.waitFor();
  await text(progress, '本轮发现候选').locator('..').getByText('2', { exact: true }).waitFor();
  await details.click();
  await progress.getByText('已返回检查状态', { exact: true }).waitFor();
  await text(page, '本轮总结暂未生成，以下为上一次成功结果；系统会自动重试。').waitFor();
  await text(page, entry.quote).waitFor();
  await button(page, '查看证据 1').click();
  const dialog = page.getByRole('dialog', { name: '观点证据' });
  await text(dialog, '早期判断证据').waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await button(page, '我的关注池').click();
  const pool = page.getByRole('region', { name: '关注池观点' });
  await text(pool, entry.summary).waitFor();
  await text(pool, `原文日期 ${previous}`).waitFor();
  await pool.getByText(new RegExp(`首次入池 ${day}`)).waitFor();
  assert.equal(await pool.getByRole('link', { name: '查看原文' }).getAttribute('href'), entry.canonicalUrl);
  await page.getByLabel('筛选话题').selectOption('');
  await text(pool, entry.summary).waitFor();
  await button(page, '未读').click();
  await button(pool, '标记已读').click();
  await text(pool, '没有未读观点。').waitFor();
  await button(page, '话题管理').click();
  await button(page, '暂停').click();
  await button(page, '恢复').waitFor();
  await button(page, '恢复').click();
  await button(page, '暂停').waitFor();
  await button(page, '删除').click();
  await button(page, '确认删除').click();
  await text(page, '还没有关注话题。').waitFor();
  assert.equal(page.url(), `${origin}/?tab=topics`);
});

const gate = Promise.withResolvers(), sent = Promise.withResolvers(), replied = Promise.withResolvers();
const privateQuery = '只属于 A 的秘密追踪内容';
journey('a late account-A response stays hidden after account B signs in', async page => {
  try {
    await signIn(page);
    await sent.promise;
    await page.getByTitle('退出登录', { exact: true }).click();
    await signIn(page, true);
    await text(page, '还没有关注话题。').waitFor();
  } finally { gate.resolve(); }
  await replied.promise;
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.equal(await text(page, privateQuery).count(), 0);
  assert.equal(page.url(), `${origin}/?tab=topics`);
  assert.equal(await page.evaluate(query => JSON.stringify({ ...localStorage, ...sessionStorage }).includes(query), privateQuery), false);
}, { override: async (route, url) => {
  if (url.pathname === '/api/topics' && route.request().headers().authorization === 'Bearer token-A') {
    sent.resolve(); await gate.promise;
    try { await api(route, { topics: [{ ...topic, query: privateQuery }], availability: 'ready' }); }
    catch { /* The tab may already have aborted this request. */ }
    finally { replied.resolve(); }
    return true;
  }
  return false;
} });

journey('disabled work still leaves verified evidence readable on a mobile dark screen', async (page, state) => {
  state.availability = 'worker_disabled'; state.topics = [topic]; state.content = true;
  await signIn(page);
  await button(page, '打开菜单').click();
  await button(page, '暗黑').click();
  await button(page, '关闭侧边栏').click();
  assert.equal(await page.locator('html').evaluate(el => el.classList.contains('dark')), true);
  await text(page, '自动搜源已暂停，历史观点仍可阅读。').waitFor();
  await button(page, '历史').click();
  await text(page, entry.summary).waitFor();
  assert.equal(await page.getByText('本轮无已核验新增').count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
}, { viewport: { width: 390, height: 844 } });

journey('a temporary configuration error differs from missing configuration and leaves the pool readable', async (page, state) => {
  state.availability = 'provider_unavailable'; state.topics = [topic]; state.content = true;
  await signIn(page);
  await text(page, '暂时无法读取搜源或分析配置，历史观点仍可阅读。').waitFor();
  assert.equal(await page.getByText('尚未配置').count(), 0);
  await button(page, '历史').click();
  await text(page, entry.summary).waitFor();
});

journey('completed topic follows Beijing midnight without losing an explicitly chosen history date', async (page, state) => {
  state.topics = [topic]; state.content = true;
  await page.clock.install({ time: new Date('2026-12-17T15:58:45.000Z') });
  await signIn(page);
  await button(page, '总结结论').click();
  await text(page, '已完成').waitFor();
  await page.clock.pauseAt(new Date('2026-12-17T15:59:55.000Z'));
  const picker = page.getByLabel('总结日期（北京时间）');
  assert.equal(await picker.inputValue(), '2026-12-17');
  const dayResponse = expected => page.waitForResponse(r => {
    const url = new URL(r.url());
    return url.pathname.endsWith('/day') && url.searchParams.get('day') === expected;
  });
  const next = dayResponse('2026-12-18');
  await page.clock.fastForward(6_000);
  await next;
  assert.equal(await picker.inputValue(), '2026-12-18');
  await page.clock.resume();

  const chosen = dayResponse('2026-12-16');
  await picker.fill('2026-12-16');
  await chosen;
  await page.clock.fastForward(86_400_000);
  assert.equal(await picker.getAttribute('max'), '2026-12-19');
  assert.equal(await picker.inputValue(), '2026-12-16');
});

journey('a completed topic refreshes the today pool at Beijing midnight', async (page, state) => {
  state.topics = [topic]; state.content = true;
  await page.clock.install({ time: new Date('2026-12-17T15:58:45.000Z') });
  await signIn(page);
  await page.getByLabel('筛选话题').selectOption(topic.id);
  await text(page, '已完成').waitFor();
  await page.clock.pauseAt(new Date('2026-12-17T15:59:55.000Z'));
  const pool = page.getByRole('region', { name: '关注池观点' });
  await text(pool, entry.summary).waitFor();
  state.content = false;
  await page.clock.fastForward(6_000);
  await text(pool, '今天尚未收到已核验观点。核验通过后会自动入池。').waitFor();
  assert.equal(await text(pool, entry.summary).count(), 0);
});

journey('live pool preserves a keyword and existing cards while a verification refresh is slow', async (page, state) => {
  state.topics = [topic];
  const pool = page.getByRole('region', { name: '关注池观点' });
  const search = page.getByRole('searchbox', { name: '检索已入池观点' });
  await page.clock.install({ time: new Date(now) });
  await signIn(page);
  await page.getByLabel('筛选话题').selectOption(topic.id);
  await page.getByRole('region', { name: '话题同步状态' }).getByText(/有 2 个候选待核验/).waitFor();
  await text(page, '每 5 秒自动更新').waitFor();
  await search.fill('  托管  ');
  await page.clock.runFor(300);
  await text(pool, entry.summary).waitFor();
  assert.equal(state.keyword, '托管');
  assert.equal(state.page, '1');
  const held = Promise.withResolvers();
  const started = Promise.withResolvers();
  state.holdFeed = { promise: held.promise, notify: started.resolve };
  try {
    await page.clock.fastForward(5_001);
    await started.promise;
    const feedCalls = state.searchCalls;
    await page.clock.fastForward(5_001);
    assert.equal(state.searchCalls, feedCalls, 'a poll must not replace a slow in-flight request');
    assert.equal(await text(pool, entry.summary).count(), 1);
    state.content = true;
    held.resolve();
    await text(pool, '新的托管观点').waitFor();
    assert.equal(await search.inputValue(), '  托管  ');
  } finally { held.resolve(); }
  await search.fill('未命中');
  await page.clock.runFor(300);
  await text(pool, '当前范围内没有匹配的已入池观点。').waitFor();
  await button(page, '清空检索').click();
  await text(pool, entry.summary).waitFor();
  assert.equal(await search.inputValue(), '');
}, { override: async (route, url, state) => {
  if (url.pathname.endsWith('/day')) {
    await api(route, { sync: { ...sync, state: 'verifying', pendingCandidates: 2 },
      analysis: { day, state: 'failed', lastGood: null, retryPending: false } });
    return true;
  }
  if (url.pathname !== '/api/topics/feed') return false;
  const keyword = url.searchParams.get('keyword');
  if (keyword === '托管') state.searchCalls = (state.searchCalls || 0) + 1;
  state.keyword = keyword;
  state.page = url.searchParams.get('page');
  if (state.holdFeed && keyword === '托管') {
    const hold = state.holdFeed;
    hold.notify();
    await hold.promise;
  }
  const items = keyword === '未命中' ? [] : state.content
    ? [{ ...entry, evidenceKey: 'fresh', summary: '新的托管观点' }, entry] : [entry];
  await api(route, { items, page: Number(state.page), total: items.length });
  return true;
} });

journey('the default all-topics today pool displays arrivals without a manual refresh', async (page, state) => {
  state.topics = [topic];
  await page.clock.install({ time: new Date(now) });
  await signIn(page);
  const pool = page.getByRole('region', { name: '关注池观点' });
  await text(pool, '今天尚未收到已核验观点。可选择话题查看同步状态。').waitFor();
  state.content = true;
  await page.clock.fastForward(30_001);
  await text(pool, entry.summary).waitFor();
  assert.equal(await page.getByLabel('筛选话题').inputValue(), '');
  assert.equal(await button(page, '今日新增').getAttribute('aria-pressed'), 'true');
});

journey('a completed selected topic refreshes the current page without moving the reader', async (page, state) => {
  state.topics = [topic];
  await page.clock.install({ time: new Date(now) });
  await signIn(page);
  await page.getByLabel('筛选话题').selectOption(topic.id);
  await button(page, '下一页').click();
  const pool = page.getByRole('region', { name: '关注池观点' });
  await text(pool, '第 2 页 · 共 50 条').waitFor();
  await button(page, '上一页').scrollIntoViewIfNeeded();
  const scroll = () => page.evaluate(() => document.scrollingElement.scrollTop);
  const scrollBefore = await scroll();
  assert.ok(scrollBefore > 0);
  state.content = true;
  await page.clock.fastForward(30_001);
  await text(pool, '第 2 页 · 共 51 条').waitFor();
  assert.equal(await scroll(), scrollBefore);
  assert.equal(await page.getByLabel('筛选话题').inputValue(), topic.id);
}, { override: async (route, url, state) => {
  if (url.pathname.endsWith('/day')) {
    await api(route, { sync, analysis: { day, state: 'ready', lastGood: snapshot, retryPending: false } });
    return true;
  }
  if (url.pathname !== '/api/topics/feed') return false;
  const page = Number(url.searchParams.get('page'));
  const items = Array.from({ length: 25 }, (_, i) => ({ ...entry, evidenceKey: `fixture-${page}-${i}` }));
  await api(route, { items, page, total: state.content ? 51 : 50 });
  return true;
} });

const newTopic = { ...topic, id: '00000000-0000-4000-8000-000000000012', query: '能源储存长期发展' };
const topicListGate = Promise.withResolvers();
journey('a second saved topic loads its own status before the refreshed topic list returns', async (page, state) => {
  state.topics = [topic];
  try {
    await signIn(page);
    await button(page, '总结结论').click();
    await text(page, entry.quote).waitFor();
    await button(page, '新增话题').click();
    await page.getByLabel('我想追踪').fill(newTopic.query);
    await button(page, '保存并开始追踪').click();
    await text(page.getByRole('region', { name: '话题同步状态' }), '等待首采').waitFor();
    assert.equal(await button(page, '我的关注池').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByLabel('筛选话题').inputValue(), newTopic.id);
    assert.equal(await text(page, entry.quote).count(), 0);
  } finally { topicListGate.resolve(); }
}, { override: async (route, url, state) => {
  if (url.pathname === '/api/topics' && route.request().method() === 'POST') {
    state.saves++;
    state.topics = [topic, newTopic];
    await route.fulfill({ status: 201, json: { topic: newTopic } });
  } else if (url.pathname === '/api/topics' && state.saves) {
    await topicListGate.promise;
    await api(route, { topics: state.topics, availability: state.availability });
  } else if (url.pathname === `/api/topics/${newTopic.id}/day`) {
    await api(route, { sync: { state: 'waiting_first', latest: null, lastCompletedAt: null, waitReason: null },
      analysis: { day, state: 'waiting', lastGood: null, retryPending: false } });
  } else if (url.pathname.endsWith('/day')) {
    await api(route, { sync, analysis: { day, state: 'ready', lastGood: snapshot, retryPending: false } });
  } else return false;
  return true;
} });

journey('paused progress remains visible above results on mobile without promising auto-update', async (page, state) => {
  state.topics = [{ ...topic, enabled: false }]; state.content = true;
  await signIn(page);
  await page.getByLabel('筛选话题').selectOption(topic.id);
  const progress = page.getByRole('region', { name: '话题同步状态' });
  await progress.getByRole('status').getByText('暂停', { exact: true }).waitFor();
  await progress.getByText(/保留.*待核验/).waitFor();
  assert.equal(await progress.getByText(/每 30 秒|后台分批读取/).count(), 0);
  const range = await page.getByRole('group', { name: '按入池范围筛选' }).boundingBox();
  const panel = await progress.boundingBox();
  assert.ok(panel.y < range.y && panel.y + panel.height <= 844);
}, { viewport: { width: 390, height: 844 }, override: async (route, url) => {
  if (!url.pathname.endsWith('/day')) return false;
  await api(route, { sync: { ...sync, state: 'paused', pendingCandidates: 2 }, analysis: { day, state: 'waiting', lastGood: null, retryPending: false } });
  return true;
} });

journey('a queued summary explains an exhausted quota without marking search as failed', async (page, state) => {
  state.topics = [topic];
  await signIn(page);
  await button(page, '总结结论').click();
  const analysis = page.getByRole('region', { name: '话题总结结论' });
  await analysis.getByRole('status').getByText(/总结因今日额度用尽而延后/).waitFor();
  await page.getByRole('region', { name: '话题同步状态' }).getByRole('status').getByText('已完成', { exact: true }).waitFor();
}, { override: async (route, url) => {
  if (!url.pathname.endsWith('/day')) return false;
  await api(route, { sync, analysis: { day, state: 'waiting', lastGood: null, retryPending: false, waitReason: 'budget' } });
  return true;
} });

const comparedQuotes = '当日原话：机构托管影响比特币采用。\n此前原话：基础设施仍待完善。';
journey('compared excerpts appear as separate lines with links to both evidence entries', async (page, state) => {
  state.topics = [topic]; state.content = true;
  await signIn(page);
  await button(page, '总结结论').click();
  const analysis = page.getByRole('region', { name: '话题总结结论' });
  await button(analysis, '查看证据 2').waitFor();
  assert.equal(await analysis.locator('blockquote').innerText(), comparedQuotes);
}, { override: async (route, url) => {
  if (!url.pathname.endsWith('/day')) return false;
  await api(route, { sync, analysis: { day, state: 'ready', retryPending: false, lastGood: { ...snapshot,
    highlights: [{ ...snapshot.highlights[0], text: comparedQuotes, evidenceIds: [entry.topics[0].entryId, earlier.topics[0].entryId] }],
  } } });
  return true;
} });

journey('a failed summary with a backup refreshes when its queued retry finishes', async (page, state) => {
  state.topics = [topic]; state.content = true;
  await page.clock.install({ time: new Date(now) });
  await signIn(page);
  await button(page, '总结结论').click();
  const analysis = page.getByRole('region', { name: '话题总结结论' });
  await text(analysis, '本轮总结暂未生成，以下为上一次成功结果；系统会自动重试。').waitFor();
  state.summaryReady = true;
  await page.clock.fastForward(30_001);
  await text(analysis, '自动重试后的总结结论。').waitFor();
}, { override: async (route, url, state) => {
  if (!url.pathname.endsWith('/day')) return false;
  await api(route, { sync, analysis: state.summaryReady
    ? { day, state: 'ready', retryPending: false, lastGood: { ...snapshot,
      highlights: [{ ...snapshot.highlights[0], text: '自动重试后的总结结论。' }] } }
    : { day, state: 'failed', retryPending: true, lastGood: snapshot } });
  return true;
} });

const overviewFixtures = [
  { ...topic, query: '排队话题', sync: { state: 'waiting_first', lastCompletedAt: null, latest: null, waitReason: null } },
  { ...newTopic, query: '运行话题', sync: { ...sync, state: 'running', latest: { ...sync.latest, status: 'running', finishedAt: null, inserted: 0 } } },
  { ...topic, id: '00000000-0000-4000-8000-000000000013', query: '核验话题', sync: { ...sync, state: 'verifying', pendingCandidates: 7, latest: { ...sync.latest, discovered: 7, inserted: 0 } } },
  { ...topic, id: '00000000-0000-4000-8000-000000000014', query: '失败话题', sync: { ...sync, state: 'failed', latest: { ...sync.latest, status: 'failed', discovered: 0, inserted: 0 } } },
  { ...topic, id: '00000000-0000-4000-8000-000000000015', query: '无新增话题', sync: { ...sync, latest: { ...sync.latest, discovered: 0, inserted: 0, blocked: 0 } } },
];

journey('UX P1 all topics distinguish queued, running, verifying, failed and confirmed zero', async (page, state) => {
  state.topics = overviewFixtures.map(({ sync, ...subscription }) => subscription);
  await signIn(page);
  const overview = page.getByRole('region', { name: '全部话题同步状态' });
  await text(overview, '今日新增 0 条').waitFor();
  for (const [name, status] of [
    ['排队话题', '等待首采'], ['运行话题', '处理中'], ['核验话题', '核验原文中'], ['失败话题', '检索失败'], ['无新增话题', '本轮无已核验新增'],
  ]) {
    const row = overview.getByRole('listitem').filter({ hasText: name });
    await text(row, status).waitFor();
  }
  await text(overview.getByRole('listitem').filter({ hasText: '核验话题' }), '7 个候选待核验').waitFor();
  await button(overview, '失败话题').click();
  assert.equal(await page.getByLabel('筛选话题').inputValue(), overviewFixtures[3].id);
  await page.getByRole('region', { name: '话题同步状态' }).getByRole('status').getByText('失败', { exact: true }).waitFor();
}, { override: async (route, url) => {
  const fixture = overviewFixtures.find(item => url.pathname === `/api/topics/${item.id}/day`);
  if (!fixture) return false;
  await api(route, { analysis: { day, state: 'waiting', lastGood: null, retryPending: false }, sync: fixture.sync });
  return true;
} });

journey('UX P1 an analysis-only run is not presented as a new search', async (page, state) => {
  state.topics = [topic];
  await signIn(page);
  const overview = page.getByRole('region', { name: '全部话题同步状态' });
  await text(overview, '处理中').waitFor();
  await button(page, '总结结论').click();
  const status = page.getByRole('region', { name: '话题同步状态' }).getByRole('status');
  await text(status, '处理中').waitFor();
  const summary = page.getByRole('region', { name: '话题总结结论' });
  await text(summary, '任务正在处理，完成后会自动更新此页。').waitFor();
}, { override: async (route, url) => {
  if (!url.pathname.endsWith('/day')) return false;
  // An analysis retry holds the same running lease as discovery, with already searched sources.
  await api(route, { analysis: { day, state: 'waiting', lastGood: null, retryPending: true },
    sync: { ...sync, state: 'running', latest: { ...sync.latest, status: 'running', finishedAt: null } } });
  return true;
} });

journey('UX P1 recovery updates the all-topics pool without resetting the selected page or polling while the tab is hidden', async (page, state) => {
  state.topics = [topic]; state.availability = 'provider_unavailable';
  await page.clock.install({ time: new Date(now) });
  await signIn(page);
  await text(page, '暂时无法读取搜源或分析配置，历史观点仍可阅读。').waitFor();
  const pool = page.getByRole('region', { name: '关注池观点' });
  await button(pool, '下一页').click();
  await text(pool, '第 2 页 · 共 26 条').waitFor();
  state.availability = 'ready'; state.content = true;
  await page.clock.fastForward(95_000);
  await text(pool, '恢复后的原文').waitFor();
  await text(pool, '第 2 页 · 共 27 条').waitFor();
  assert.equal(await page.getByLabel('筛选话题').inputValue(), '');
  assert.equal(await button(page, '今日新增').getAttribute('aria-pressed'), 'true');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const calls = state.privateCalls;
  await page.clock.fastForward(95_000);
  assert.equal(state.privateCalls, calls);
  const visible = page.waitForRequest(r => new URL(r.url()).pathname === '/api/topics');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await visible;
}, { override: async (route, url, state) => {
  if (url.pathname !== '/api/topics/feed') return false;
  const page = Number(url.searchParams.get('page'));
  const items = [{ ...entry, summary: state.content ? '恢复后的原文' : entry.summary }];
  await api(route, { items, page, total: state.content ? 27 : 26 });
  return true;
} });

const recoveringConfigGate = Promise.withResolvers();
journey('UX P1 a config poll that finishes while hidden does not start another private read', async (page, state) => {
  state.topics = [topic]; state.availability = 'provider_unavailable';
  await page.clock.install({ time: new Date(now) });
  try {
    await signIn(page);
    const unavailable = text(page, '暂时无法读取搜源或分析配置，历史观点仍可阅读。');
    await unavailable.waitFor();
    await text(page.getByRole('region', { name: '全部话题同步状态' }), '自动采集不可用').waitFor();
    const pool = page.getByRole('region', { name: '关注池观点' });
    await text(pool, '今天尚未收到已核验观点。可选择话题查看同步状态。').waitFor();
    const reads = [];
    page.on('request', request => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith('/api/topics/')) reads.push(path);
    });
    state.holdConfigPoll = true;
    const isConfig = request => new URL(request.url()).pathname === '/api/topics';
    const requested = page.waitForRequest(isConfig);
    const recovered = page.waitForResponse(response => isConfig(response.request()));
    await page.clock.fastForward(30_001);
    await requested;
    const setHidden = value => page.evaluate(value => {
      Object.defineProperty(document, 'hidden', { configurable: true, value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, value);
    await setHidden(true);
    state.availability = 'ready'; state.content = true;
    recoveringConfigGate.resolve();
    await (await recovered).finished();
    await unavailable.waitFor({ state: 'hidden' });
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    assert.deepEqual(reads, [], 'a late config response must not refresh feed or status in a hidden tab');
    await setHidden(false);
    await text(pool, entry.summary).waitFor();
    await text(page.getByRole('region', { name: '全部话题同步状态' }), '已完成').waitFor();
  } finally { recoveringConfigGate.resolve(); }
}, { override: async (route, url, state) => {
  if (url.pathname !== '/api/topics' || !state.holdConfigPoll) return false;
  state.holdConfigPoll = false;
  await recoveringConfigGate.promise;
  await api(route, { topics: state.topics, availability: state.availability });
  return true;
} });

journey('UX P2 Back restores the selected topic and historical summary without retaining them on sign-out', async (page, state) => {
  state.topics = [topic, newTopic];
  await page.clock.install({ time: new Date(now) });
  await signIn(page);
  await button(page, '总结结论').click();
  const picker = page.getByLabel('总结日期（北京时间）');
  await page.getByLabel('筛选话题').selectOption(newTopic.id);
  await picker.fill(previous);
  const summary = page.getByRole('region', { name: '话题总结结论' });
  await text(summary, '历史日期的总结').waitFor();
  assert.equal(await page.getByText(/7 个候选待核验/).count(), 0);
  await button(page, '近期异动流').click();
  await page.getByRole('heading', { name: '近期异动流' }).waitFor();
  const calls = state.privateCalls;
  await page.clock.fastForward(95_000);
  assert.equal(state.privateCalls, calls);
  await page.goBack();
  await text(summary, '历史日期的总结').waitFor();
  assert.equal(await picker.inputValue(), previous);
  assert.equal(await page.getByLabel('筛选话题').inputValue(), newTopic.id);
  assert.equal(await page.getByText(/7 个候选待核验/).count(), 0);
  assert.equal(page.url(), `${origin}/?tab=topics`);
  assert.equal(await page.evaluate(id => JSON.stringify({ ...localStorage, ...sessionStorage }).includes(id), newTopic.id), false);
  await button(page, '近期异动流').click();
  await page.getByTitle('退出登录', { exact: true }).click();
  await page.goBack();
  await button(page, '登录后开始追踪').waitFor();
  await signIn(page, true);
  await text(page.getByRole('region', { name: '关注池观点' }), '今天尚未收到已核验观点。可选择话题查看同步状态。').waitFor();
  assert.equal(await page.getByLabel('筛选话题').inputValue(), '');
  assert.equal(await picker.count(), 0);
  assert.equal(await button(page, '今日新增').getAttribute('aria-pressed'), 'true');
}, { override: async (route, url) => {
  if (!url.pathname.endsWith('/day')) return false;
  const selected = url.searchParams.get('day');
  const history = url.pathname === `/api/topics/${newTopic.id}/day` && selected === previous;
  await api(route, history
    ? { sync: { ...sync, pendingCandidates: 0, latest: { ...sync.latest, day: previous } }, analysis: {
      day: previous, state: 'ready', retryPending: false,
      lastGood: { ...snapshot, highlights: [{ ...snapshot.highlights[0], text: '历史日期的总结' }] },
    } }
    : { sync: { ...sync, state: 'verifying', pendingCandidates: 7 }, analysis: { day: selected, state: 'waiting', lastGood: null, retryPending: false } });
  return true;
} });

journey('UX P2 mobile actions and comparison modes do not duplicate quotes and both modes open evidence', async (page, state) => {
  state.topics = [topic]; state.content = true;
  await signIn(page);
  await button(page, '各方观点').click();
  const comparison = page.getByRole('region', { name: '各方观点比较' });
  await text(comparison, perspectiveStatements[1].quote).first().waitFor();
  assert.equal(await comparison.locator('blockquote').count(), 2);
  const actions = page.getByRole('group', { name: '话题操作' });
  const manage = button(actions, '话题管理');
  const manageBox = await manage.boundingBox();
  const createBox = await button(actions, '新增话题').boundingBox();
  assert.ok(Math.abs(manageBox.y - createBox.y) < 4, 'manage stays in the header action row');
  assert.equal(await page.getByRole('navigation', { name: '话题功能' }).getByRole('button').count(), 3);
  const group = page.getByRole('group', { name: '观点展示方式' });
  const similarities = button(group, '按相似判断');
  const speakers = button(group, '按发言人');
  assert.equal(await similarities.getAttribute('aria-pressed'), 'true');
  const dialog = page.getByRole('dialog', { name: '观点证据' });
  for (const mode of [similarities, speakers]) {
    await mode.click();
    assert.equal(await mode.getAttribute('aria-pressed'), 'true');
    assert.equal(await comparison.locator('blockquote').count(), 2);
    assert.equal(await comparison.getByRole('region', { name: mode === speakers ? '相似观点统计' : '逐人观点' }).count(), 0);
    await button(comparison, '查看 Fixture Analyst 的原话证据').click();
    await text(dialog, '早期判断证据').waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  }
  await manage.click();
  await text(page.getByRole('region', { name: '已配置话题' }), title).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}, { viewport: { width: 390, height: 844 } });

journey('per-topic perspectives compare named speakers, keep group counts auditable, and open exact evidence', async (page, state) => {
  state.topics = [topic]; state.content = true;
  await signIn(page);
  await button(page, '各方观点').click();
  const comparison = page.getByRole('region', { name: '各方观点比较' });
  await text(comparison, entry.quote).first().waitFor();
  await text(comparison, perspectiveStatements[1].quote).first().waitFor();
  await comparison.getByText(/2 位发言人/).first().waitFor();
  await comparison.getByText('独立原文 2 篇').first().waitFor();
  const rangeResponse = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname.endsWith('/perspectives') && url.searchParams.get('range') === '30d';
  });
  await button(comparison, '近30天').click();
  await rangeResponse;
  assert.equal(state.perspectiveRange, '30d');
  await button(comparison, '查看 Fixture Analyst 的原话证据').first().click();
  const dialog = page.getByRole('dialog', { name: '观点证据' });
  await text(dialog, '早期判断证据').waitFor();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
});
