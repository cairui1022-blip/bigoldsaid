import express from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { TopicWatchConflict, type TopicWatchRepository } from '../db/topicWatchRepository.ts';
import { TOPIC_FEED_KEYWORD_MAX, type TopicAvailability } from '../types/topicWatch.ts';
import { validPublicationDay, publicationDate } from '../lib/publicationWindow.ts';
import {
  cachedPerspectivePlan, generateTopicPerspectiveGroups, prepareTopicPerspectives, renderTopicPerspectives,
  resolveTopicPerspectives, topicPerspectiveFromDay, type TopicPerspectiveGenerator,
} from '../lib/topicWatchPerspectives.ts';

const topicText = (minimum: number, maximum: number) => z.string().trim().refine(text => {
  const length = [...text].length;
  return length >= minimum && length <= maximum && !text.includes('\0');
}, `请输入 ${minimum}–${maximum} 个字符`);
const topicFields = {
  query: topicText(2, 120),
  aliases: z.array(topicText(1, 30)).max(8),
  excludes: z.array(topicText(1, 30)).max(8),
};
const addTopicInput = z.strictObject({ ...topicFields, aliases: topicFields.aliases.default([]), excludes: topicFields.excludes.default([]) });
const topicPatch = z.strictObject({ ...topicFields, enabled: z.boolean() }).partial().refine(body => Object.keys(body).length > 0);
const topicId = z.uuid();
const topicDay = z.string().refine(day => validPublicationDay(day) !== null);
const topicPage = z.string().regex(/^[1-9]\d{0,3}$/u).transform(Number).default(1);
const feedQuery = z.strictObject({
  topicId: topicId.optional(), scope: z.enum(['today', 'unread', 'history']).default('today'), day: topicDay.optional(),
  page: topicPage, keyword: topicText(0, TOPIC_FEED_KEYWORD_MAX).optional(),
});
const readEntry = z.strictObject({ topicId, entryId: z.uuid() });
const markReadInput = z.strictObject({ items: z.array(readEntry).min(1).max(25) });
const opsQuery = z.strictObject({ date: topicDay, page: topicPage });
const perspectiveQuery = z.strictObject({ range: z.enum(['7d', '30d', 'all']).default('all') });
const privateNoStore: express.RequestHandler = (_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); };

type TopicClientRepo = Pick<TopicWatchRepository, 'listTopics' | 'addTopic' | 'updateTopic' | 'deleteTopic' |
  'listTopicEntries' | 'getTopicEntry' | 'getTopicDay' | 'markTopicRead' | 'readTopicPerspectiveSource' |
  'getTopicPerspectivePlan' | 'saveTopicPerspectivePlan'>;

const fail = (res: express.Response, error: unknown) => {
  if (error instanceof TopicWatchConflict) {
    return res.status(409).json({ code: error.code, error: error.code === 'topic_limit'
      ? '最多保存 5 个话题，暂停的话题也计入。' : '你已经保存了相同规则的话题。' });
  }
  return res.status(503).json({ error: '话题追踪暂不可用，请稍后重试。' });
};

const wakeSafely = (wake: () => void) => {
  try { wake(); } catch { /* A scheduler outage must not turn a saved topic into a request failure. */ }
};

export interface TopicWatchRouterOptions {
  checkPerspectiveBudget?: (req: AuthRequest, res: express.Response) => boolean;
  checkRateLimit?: (key: string, maxRequests: number, windowMs: number) => boolean;
}

export function createTopicWatchRouter(
  repo: TopicClientRepo,
  getAvailability: () => TopicAvailability | Promise<TopicAvailability>,
  generatePerspectives: TopicPerspectiveGenerator = generateTopicPerspectiveGroups,
  wakeWorker: () => void = () => {},
  options: TopicWatchRouterOptions = {},
): express.Router {
  const router = express.Router();
  const inflightPerspectives = new Map<string, ReturnType<typeof resolveTopicPerspectives>>();
  router.use(privateNoStore, requireAuth);
  router.get('/', async (req: AuthRequest, res) => {
    try { return res.json({ topics: await repo.listTopics(req.user!.uid), availability: await getAvailability() }); }
    catch (error) { return fail(res, error); }
  });
  router.get('/feed', async (req: AuthRequest, res) => {
    const parsed = feedQuery.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: '关注池筛选条件无效。' });
    try {
      const feed = await repo.listTopicEntries(req.user!.uid, parsed.data);
      return feed ? res.json(feed) : res.status(404).json({ error: '话题不存在。' });
    } catch (error) { return fail(res, error); }
  });
  router.get('/:topicId/entries/:entryId', async (req: AuthRequest, res) => {
    const parsed = readEntry.safeParse(req.params);
    if (!parsed.success) return res.status(404).json({ error: '观点不存在。' });
    try {
      const item = await repo.getTopicEntry(req.user!.uid, parsed.data.topicId, parsed.data.entryId);
      return item ? res.json({ item }) : res.status(404).json({ error: '观点不存在。' });
    } catch (error) { return fail(res, error); }
  });
  router.get('/:topicId/day', async (req: AuthRequest, res) => {
    const id = topicId.safeParse(req.params.topicId);
    if (!id.success) return res.status(404).json({ error: '话题不存在。' });
    const date = z.strictObject({ day: topicDay }).safeParse(req.query);
    if (!date.success) return res.status(400).json({ error: '请选择有效的北京时间日期。' });
    try {
      const result = await repo.getTopicDay(req.user!.uid, id.data, date.data.day);
      return result ? res.json(result) : res.status(404).json({ error: '话题不存在。' });
    } catch (error) { return fail(res, error); }
  });
  router.get('/:topicId/perspectives', async (req: AuthRequest, res) => {
    const id = topicId.safeParse(req.params.topicId);
    if (!id.success) return res.status(404).json({ error: '话题不存在。' });
    const query = perspectiveQuery.safeParse(req.query);
    if (!query.success) return res.status(400).json({ error: '请选择近 7 天、近 30 天或全部范围。' });
    try {
      const today = publicationDate(new Date());
      const source = await repo.readTopicPerspectiveSource(req.user!.uid, id.data,
        topicPerspectiveFromDay(query.data.range, today));
      if (!source) return res.status(404).json({ error: '话题不存在。' });
      const prepared = prepareTopicPerspectives({ topicId: id.data, ...source }, query.data.range, today);
      let resolution;
      const cached = await repo.getTopicPerspectivePlan(req.user!.uid, id.data, query.data.range, prepared.inputHash);
      if (cached) {
        const parsed = cachedPerspectivePlan.safeParse(cached);
        if (parsed.success) resolution = { plan: parsed.data,
          semanticState: prepared.statements.length ? 'ready' as const : 'empty' as const };
      }
      if (!resolution) {
        const flightKey = `${req.user!.uid}:${id.data}:${query.data.range}:${prepared.inputHash}`;
        let pending = inflightPerspectives.get(flightKey);
        if (!pending) {
          if (prepared.statements.length > 0) {
            if (options.checkRateLimit && !options.checkRateLimit(`topic-perspectives:${req.user!.uid}`, 20, 15 * 60 * 1000)) {
              return res.status(429).json({ error: '视角归纳请求过于频繁，请稍后再试。' });
            }
            if (options.checkPerspectiveBudget && !options.checkPerspectiveBudget(req, res)) {
              return res;
            }
          }
          pending = resolveTopicPerspectives(prepared, generatePerspectives)
            .finally(() => {
              if (inflightPerspectives.get(flightKey) === pending) {
                inflightPerspectives.delete(flightKey);
              }
            });
          inflightPerspectives.set(flightKey, pending);
        }
        resolution = await pending;
        if (resolution.semanticState === 'ready' && prepared.statements.length) {
          await repo.saveTopicPerspectivePlan(req.user!.uid, id.data, query.data.range, prepared.inputHash, resolution.plan)
            .catch(() => false);
        }
      }
      return res.json(renderTopicPerspectives(prepared, resolution));
    } catch (error) { return fail(res, error); }
  });
  router.post('/read', async (req: AuthRequest, res) => {
    const parsed = markReadInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: '请选择要标记已读的观点。' });
    try { return res.json({ updated: await repo.markTopicRead(req.user!.uid, parsed.data.items) }); }
    catch (error) { return fail(res, error); }
  });
  router.post('/', async (req: AuthRequest, res) => {
    const parsed = addTopicInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: '话题需 2–120 字；同义词、排除词各最多 8 项，每项 1–30 字。' });
    try {
      const topic = await repo.addTopic(req.user!.uid, parsed.data);
      if (topic.enabled) wakeSafely(wakeWorker);
      return res.status(201).json({ topic });
    }
    catch (error) { return fail(res, error); }
  });
  router.patch('/:topicId', async (req: AuthRequest, res) => {
    const id = topicId.safeParse(req.params.topicId);
    const parsed = topicPatch.safeParse(req.body);
    if (!id.success) return res.status(404).json({ error: '话题不存在。' });
    if (!parsed.success) return res.status(400).json({ error: '话题需 2–120 字；同义词、排除词各最多 8 项，每项 1–30 字。' });
    try {
      const topic = await repo.updateTopic(req.user!.uid, id.data, parsed.data);
      if (topic?.enabled && parsed.data.enabled !== false) wakeSafely(wakeWorker);
      return topic ? res.json({ topic }) : res.status(404).json({ error: '话题不存在。' });
    } catch (error) { return fail(res, error); }
  });
  router.delete('/:topicId', async (req: AuthRequest, res) => {
    const id = topicId.safeParse(req.params.topicId);
    if (!id.success) return res.status(404).json({ error: '话题不存在。' });
    try {
      return await repo.deleteTopic(req.user!.uid, id.data) ? res.status(204).end() : res.status(404).json({ error: '话题不存在。' });
    } catch (error) { return fail(res, error); }
  });
  return router;
}

export function createTopicWatchAdminRouter(
  repo: Pick<TopicWatchRepository, 'listTopicOpsLogs'> & Partial<Pick<TopicWatchRepository, 'getTopicOpsStats'>>,
): express.Router {
  const router = express.Router();
  router.use(privateNoStore, requireAdmin);
  router.get('/stats', async (req, res) => {
    const parsed = z.strictObject({ date: topicDay }).safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: '请输入有效的北京时间日期。' });
    if (!repo.getTopicOpsStats) return res.status(503).json({ error: '话题采集健康指标暂不可用，请稍后重试。' });
    try { return res.json(await repo.getTopicOpsStats.call(repo, parsed.data.date)); }
    catch { return res.status(503).json({ error: '加载话题采集健康指标失败，请重试。' }); }
  });
  router.get('/logs', async (req, res) => {
    const parsed = opsQuery.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: '请输入有效的北京时间日期和正整数页码。' });
    try { return res.json(await repo.listTopicOpsLogs(parsed.data.date, parsed.data.page)); }
    catch { return res.status(503).json({ error: '加载每日话题抓取日志失败，请重试。' }); }
  });
  return router;
}
