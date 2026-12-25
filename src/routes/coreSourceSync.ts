import express from 'express';
import { z } from 'zod';
import type { CoreSourceSyncRepository } from '../db/coreSourceSyncRepository.ts';
import { validPublicationDay } from '../lib/publicationWindow.ts';
import { requireAdmin } from '../middleware/auth.ts';
import type { CoreQueueStatus, CoreSourceAvailability } from '../types/coreSourceSync.ts';

export type CoreSourceSyncAdminRepo = Pick<CoreSourceSyncRepository,
  'ensureReady' | 'listSources' | 'updateSource' | 'listRunLogs' | 'listCandidates' | 'scheduleRetry' | 'scheduleRecheck'>;
const sourceId = z.string().regex(/^(?:x|youtube)-[a-z0-9-]{1,60}$/);
const rowId = z.uuid();
const patch = z.strictObject({
  state: z.enum(['enabled', 'paused']).optional(),
  binding: z.strictObject({ platformId: z.string().min(1).max(24), handle: z.string().regex(/^@[A-Za-z0-9_]{1,15}$/).nullable(),
    leaderId: rowId.nullable(), confirmed: z.literal(true) }).optional(),
}).refine(value => value.state !== undefined || value.binding !== undefined);
const pageQuery = z.string().regex(/^[1-9]\d{0,2}$/).transform(Number).optional();
const logs = z.strictObject({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => !value.startsWith('0000') && !!validPublicationDay(value)), page: pageQuery });
const unavailable = (res: express.Response) => res.status(503).json({ error: '定向采集暂不可用，请稍后重试。' });
const conflicts = {
  unverified: '请先确认账号或频道归属、绑定信息及平台访问权限。',
  invalid_binding: '平台 ID、账号或人物档案无效。',
  binding_locked: '该来源已有采集历史，不可覆盖绑定。',
  binding_in_use: '该平台 ID 已绑定到另一个来源。',
  platform_disabled: '该平台未启用相应采集或发布能力，不能补跑。',
  not_eligible: '当前来源或记录状态不能补跑。',
};

export function createCoreSourceSyncAdminRouter(repo: CoreSourceSyncAdminRepo, wake: () => void,
  availability: () => CoreSourceAvailability = () => ({ collect: [], publish: [] })): express.Router {
  const router = express.Router();
  router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); }, requireAdmin);
  router.get('/sources', async (_req, res) => {
    try { await repo.ensureReady(); return res.json({ sources: await repo.listSources(), ...availability() }); }
    catch { return unavailable(res); }
  });
  router.get('/logs', async (req, res) => {
    const parsed = logs.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: '请输入有效的北京时间日期和页码。' });
    try { await repo.ensureReady(); return res.json(await repo.listRunLogs(parsed.data.date, parsed.data.page ?? 1)); }
    catch { return unavailable(res); }
  });
  router.get('/runs/:id/candidates', async (req, res) => {
    const id = rowId.safeParse(req.params.id);
    const query = z.strictObject({ page: pageQuery }).safeParse(req.query);
    if (!id.success || !query.success) return res.status(400).json({ error: '候选列表参数无效。' });
    try {
      await repo.ensureReady();
      const result = await repo.listCandidates(id.data, query.data.page ?? 1);
      return result ? res.json(result) : res.status(404).json({ error: '未找到该记录。' });
    } catch { return unavailable(res); }
  });
  router.patch('/sources/:id', async (req, res) => {
    const id = sourceId.safeParse(req.params.id);
    const input = patch.safeParse(req.body);
    if (!id.success || !input.success) return res.status(400).json({ error: '来源配置参数无效。' });
    try {
      await repo.ensureReady();
      const result = await repo.updateSource(id.data, input.data);
      if (result.status === 'updated') {
        if (result.source.state === 'enabled') wake();
        return res.json({ source: result.source });
      }
      if (result.status === 'not_found') return res.status(404).json({ error: '未找到该来源。' });
      return res.status(409).json({ error: conflicts[result.status] });
    } catch { return unavailable(res); }
  });
  for (const kind of ['retry', 'recheck'] as const) {
    router.post(kind === 'retry' ? '/runs/:id/retry' : '/candidates/:id/recheck', async (req, res) => {
      const id = rowId.safeParse(req.params.id);
      if (!id.success || !z.strictObject({}).safeParse(req.body ?? {}).success) return res.status(400).json({ error: '补跑参数无效。' });
      try {
        await repo.ensureReady();
        const platforms = availability();
        const status: CoreQueueStatus = kind === 'retry' ? await repo.scheduleRetry(id.data, platforms.collect)
          : await repo.scheduleRecheck(id.data, platforms.publish);
        if (status === 'not_found') return res.status(404).json({ error: '未找到该记录。' });
        if (status === 'platform_disabled' || status === 'not_eligible') return res.status(409).json({ error: conflicts[status] });
        if (status === 'queued') wake();
        return res.status(status === 'queued' ? 202 : 200).json({ status });
      } catch { return unavailable(res); }
    });
  }
  return router;
}
