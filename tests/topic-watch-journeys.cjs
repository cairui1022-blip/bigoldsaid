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
  await text(page, '话题总结结论').waitFor();
  await text(page, '首轮公开搜源已进入队列，开始后会自动完成核验并在此输出总结结论。').waitFor();
  assert.equal(state.saves, 1);
  state.content = true;
  await button(page, '刷新关注池').click();
  await text(page, '发现 2 条候选').waitFor();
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
  await text(pool, '今天尚未收到已核验观点。可选择话题查看同步状态。').waitFor();
  assert.equal(await text(pool, entry.summary).count(), 0);
});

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

let summaryRetryReads = 0;
journey('a failed summary with a backup refreshes when its queued retry finishes', async (page, state) => {
  state.topics = [topic]; state.content = true; summaryRetryReads = 0;
  await page.clock.install({ time: new Date(now) });
  await signIn(page);
  await button(page, '总结结论').click();
  const analysis = page.getByRole('region', { name: '话题总结结论' });
  await text(analysis, '本轮总结暂未生成，以下为上一次成功结果；系统会自动重试。').waitFor();
  await page.clock.fastForward(30_001);
  await text(analysis, '自动重试后的总结结论。').waitFor();
  assert.ok(summaryRetryReads >= 2);
}, { override: async (route, url) => {
  if (!url.pathname.endsWith('/day')) return false;
  summaryRetryReads++;
  const ready = summaryRetryReads >= 2;
  await api(route, { sync, analysis: ready
    ? { day, state: 'ready', retryPending: false, lastGood: { ...snapshot,
      highlights: [{ ...snapshot.highlights[0], text: '自动重试后的总结结论。' }] } }
    : { day, state: 'failed', retryPending: true, lastGood: snapshot } });
  return true;
} });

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
